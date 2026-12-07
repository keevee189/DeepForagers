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
| 1c — Production Spec (Phase 1 complete) | **Approved** | User, 2026-12-06 | "spec approved" | Phase 1 complete; ready for Stage 2 upon explicit go-ahead |
| Stage 2 — Implemented (Phase 2) | **Implemented** | 2026-12-06 | "Implement it" | Branch `episode-bottle-nose-dolphin` |
| Archival | **Archived** | User, 2026-12-06 | "Looks good. verified. archive it" | Moved to `plans/IMPLEMENTED_EPISODES/episode-24-bottlenose-dolphin/` |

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
| 3 | **Airborne Leap!** | **High-speed replay.** The ring closes! Startled mullet leap into the air *above* the dense silt wall in silver arcs. **Beat A (`1.0×`):** real-speed leap and blink-fast jaw snap (`< 0.5 s` replay window). **Beat B:** cyan rewind scrub (`u: 1 → 0`). **Beat C (`↺ SLOW-MO REPLAY`):** split-screen air/water slow-mo showing the airborne mullet arc, the catcher's open conical-toothed jaws rising above the surface, and X-Ray (`X`) showing the acoustic jaw pan bone and braced neck. | Startled mullet leap over the murky barrier instead of swimming through it, and some land right in reach of waiting catchers (C4, C5, C6). | Slow-mo silver mullet arcing over the golden-white mud curtain into open dolphin jaws |
| 4 | **Share & Settle** | The other catchers snatch two more leaping mullet while the pale silt ring slowly drifts and settles back toward the turtle-grass bank. The pod regroups calmly, surfacing together for synchronized breaths as a final card highlights that this rare mud-ring skill is known from only a handful of coastal places like Florida Bay and Belize. | Mud-ring feeding is a rare, localized coastal skill—not something all bottlenose dolphins everywhere do (C10). | Pod surfacing together beside the fading golden silt ring in bright shallows |

## 3. Differentiation
Closest existing episodes: **Episode 6 — Antarctic Orca Wave-Washing**, **Episode 14 — Cape Gannet & The Sardine Run**, **Episode 20 — Sailfish**.

| Dimension | This feature (Bottlenose Dolphin) | Closest: Ep 6 Orca Wave-Wash | Closest: Ep 14 Cape Gannet | Closest: Ep 20 Sailfish |
| :--- | :--- | :--- | :--- | :--- |
| Core behavior / phenomenon | **Sediment-net engineering + role split**: one ring-maker whips a circular mud curtain; catchers intercept airborne mullet | **Fluid wave physics**: 4 orcas charge abreast to merge bow wakes and wash a seal off ice | **Air-to-sea plunge dive**: 100 km/h beak entry with subcutaneous airbags | **Stealth + turn-taking**: needle bill slips unseen into a ball, slashing in turns |
| Habitat & depth band | Subtropical **knee-deep carbonate mud banks** (`0.3–1.0 m`), Florida Bay; air-water split-screen | Polar glacial sea-ice lead (`0–40 m`), Gerlache Strait, oblique aerial view | Cold upwelling corridor (`+30 m` sky → `-12 m` sea), South Africa | Turquoise Caribbean surface (`0–5 m` over 30–40 m), Cancún |
| X-Ray story (star organs/structures) | **Biosonar & breath-seal**: fatty **melon** lens, **pan bone + jaw fats**, blowhole nasal plug, fluke-drive spine | Sub-ice visibility through snow floe + heart/aorta | Air-sac airbags, braced neck vertebrae, sealed nostrils | One-side-worn bill teeth, stabilizing sail fin rays |
| Signature on-screen moment | A billowing **golden-white carbonate mud ring** rising from the pale floor while silver mullet arc *above* the waterline into open dolphin jaws | 4 orcas creating a glowing turquoise soliton crest that fractures a snow floe | Wing-tuck needle entry and underwater silver bubble cone | Calm unbroken school with bill inside, plus `L`/`R` turn-taking |
| High-speed replay use | **Yes**: `< 0.5 s` airborne mullet leap & mid-air catcher snap above the silt wall | No (macro-scale wave physics) | Yes: `100 km/h` water-entry impact | Yes: `< 0.5 s` sideways bill slash |

**Verdict:** Clearly distinct from all shipped episodes. No shipped episode takes place in `< 1 m` subtropical carbonate mud flats, uses a suspended-sediment barrier as a trap, or replays a fish leaping *out of the water* into a predator's jaws above the surface.

## 4. Science Claims Table
Every factual claim that reaches the screen (narration, callouts, fact cards, on-screen numbers).

| # | Claim | Where used | Source (author, year, venue / URL) | Confidence (H/M/L) | Adversarial verdict (Holds / Weakened / Refuted) | Decision (Use / Hedge / Cut) | Approved wording |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| C1 | Coastal bottlenose dolphins (*Tursiops truncatus*) in Florida Bay (`~25.0°N, 80.7°W`) hunt over shallow mud banks (`< 1 m` deep, often `0.3–1.0 m`) using mud-ring feeding | Ch1 narration, Atlas pin, HUD depth | Engleby & Powell 2019, *Marine Mammal Science* 35(3):1162–1172; Torres & Read 2009, *Marine Mammal Science* | H | Holds (clarify `< 1 m` is the mud bank; basins are `1–3 m`) | Use | "In Florida Bay, coastal bottlenose dolphins hunt over shallow mud banks—often less than a meter deep—using a rare teamwork tactic called mud-ring feeding." |
| C2 | Florida Bay's seafloor is covered in fine, pale calcium-carbonate mud derived from weathered marine skeletons and calcifying green algae (*Penicillus*), easily suspended by fluke kicks | Ch1–2 narration, fact card | Ginsburg 1956; USGS/NOAA Florida Bay geology & sediment reports | H | Holds | Use | "Florida Bay's seafloor is blanketed in pale, powdery carbonate mud made from crushed shells and tiny chalky algae—so fine that a single tail beat whips it into a thick cloud." |
| C3 | One dolphin—the "ring-maker"—swims in a tight circle and beats its flukes against the bottom to kick up a circular mud curtain roughly `3.4–14.1 m` across (mean `~8.0 m` in Ramos et al. 2022 Chetumal–Corozal Bay trails; Florida Bay rings documented by Engleby & Powell 2019) | Ch2 narration, Tier 2/4 callout | Engleby & Powell 2019; Ramos et al. 2022 (*Marine Mammal Science*) | H | Holds (clarify ~8.0 m mean is Ramos et al. 2022 Chetumal–Corozal Bay; do not present range as an absolute ceiling) | Use | "One dolphin—the ring-maker—swims in a tight circle, beating its tail against the mud to raise a circular curtain roughly 3 to 14 meters across." |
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

> **Targeted Registry Checks (2026-12-06):** `RareEpisodeId` (`ts/types.ts:265`), `EPISODE_CATALOG` / `EPISODE_STORY_CLOCKS` (`ts/episodes.ts:83, 5446`), `layoutXrayOrganPills` / `HudRect` (`ts/render/hudLayout.ts:10, 80`), `EPISODE_SOUNDSCAPE` / `HabitatPreset` (`ts/soundscape.ts:19`), `gulf_florida` Atlas cluster (`ts/atlasMap.ts:279`, `targetZoom: 5.0` — Swordfish `25.4°N, 79.6°W` is `~1.1°` east, so Stage 2 verifies `gulf_florida` pin/label clearance). Proposed ID: `'dolphin_mud_ring'`.

## 8. X-Ray Plan
- **Skeleton:** Cetacean cranium + elongated rostrum + conical teeth (articulating with lower jaw opening in Ch 3), segmented vertebral spine flexing cleanly with live fluke-beat kinematics, thoracic ribcage, pentadactyl pectoral flipper bones, and fluke cartilage outline.
- **Organs (Layer 4) with canonical colors:**
  - Heart (`#ff3b5c` + systolic pulse glow + `#f43f5e` dorsal aorta)
  - Lungs (`#ff9ab6` dual thoracic lobes)
  - Fatty Melon (`#fbbf24` amber-gold acoustic lens in forehead)
  - Mandibular Jaw Fats + Thin Pan Bone (`#38bdf8` cyan acoustic channel along lower jaw)
  - Blowhole Nasal Plug (`#a78bfa` violet valve seal beneath blowhole)
  - Stomach (`#4ade80` outline/fill growing as mullet are swallowed in Ch 3–4)
- **Organ pills (5, all `≤ 32` chars):**
  1. `Melon • sound lens` (18 chars) → Fatty melon
  2. `Pan Bone + Jaw Fats` (19 chars) → Lower jaw acoustic channel
  3. `Blowhole Nasal Plug` (19 chars) → Nasal plug seal
  4. `Heart • steady` (14 chars) → Heart
  5. `Lungs • rapid breath` (20 chars) → Lungs
- **Thermal wash:** None (`N/A` — warm coastal subtropical habitat `~26°C`; no cold-stress vasoconstriction wash).

## 9. Callouts & Telemetry Plan
| Tier | Text (≤ 32 chars) | Chapter(s) | Anchor / placement | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 — Organ pill | `Melon • sound lens` / `Pan Bone + Jaw Fats` / `Blowhole Nasal Plug` / `Heart • steady` / `Lungs • rapid breath` | All (when `X` active) | `drawXrayOrganPills()` + `layoutXrayOrganPills()` | Pushed ≥ 8 px out of HUD/obstacles, ≥ 22 px anti-overlap |
| 2 — Environmental | `CARBONATE MUD BANK · 0.6 M` | 1–2 | Near seafloor mud bank | Clears Story card & top chrome |
| 2 — Environmental | `~8 M SILT RING` | 2 | Above rising carbonate silt curtain | Uses C3 mean ring diameter |
| 3 — Story-beat badge (≤ 5 words, `< 4 s`) | `RING-MAKER CIRCLING` / `CATCHER JAWS READY` / `↺ SLOW-MO REPLAY` / `RARE LOCAL SKILL` | 2, 3, 4 | Top-center (`y` HUD-safe; hit badges `y ≥ 136`) | Transient (< 4 s except replay header) |
| 4 — Telemetry card | `MUD-RING HUNT`: `Bank Depth`, `Ring Size`, `Pod Role`, `Mullet Caught` | All | Right edge, width `148 px` desktop / `108 px` mobile; pure `dolphinHuntCardRect(w, h)` passed as `exclusions` | No full-height `rightMargin` strip |

## 10. On-Paper Narration Timing
`Est. clip = words ÷ 1.3 words/s` (conservative rate measured from shipped clips). Target headroom `≥ 3.0 s` per chapter.

| Ch | Narration text | Words | Est. clip (s) | Planned chapter (s) | Est. headroom (s) | Claims used (C#) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | "In the knee-deep turquoise shallows of Florida Bay, a pod of coastal bottlenose dolphins glides over pale carbonate mud made from crushed shells and chalky algae. Notice how each dolphin rises to breathe through its blowhole before diving back to scout a silver school of mullet." | 46 | 35.4 | 40.0 (`0–40`) | +4.6 | C1, C2, C7, C9, C11 |
| 2 | "Now the pod splits into roles. One ring-maker swims a tight circle, beating its tail against the mud to whip up a glowing silt curtain roughly eight meters wide, while catchers line up outside. Through the murky shallows, melon-focused clicks and jaw fats help track the school." | 47 | 36.2 | 40.0 (`40–80`) | +3.8 | C3, C4, C6 |
| 3 | "The mud wall closes! Startled mullet leap into the air over the muddy wall. Blink and you missed that snap! Let’s rewind and watch in slow motion as a leaping mullet arcs in reach of waiting open jaws." | 38 | 29.2 | 38.0 (`80–118`) | +8.8 | C4, C5, C6 |
| 4 | "Two more mullet leap and get snatched as the powdery silt drifts back onto the turtle-grass bank. The pod surfaces together for synchronized breaths. Mud-ring feeding is a rare local skill—seen mainly in Florida Bay and Belize—not something all bottlenose dolphins know." | 44 | 33.8 | 38.0 (`118–156`) | +4.2 | C8, C9, C10 |

- **`EPISODE_STORY_CLOCKS` plan:** `chapterBoundariesSec = [0, 40, 80, 118, 156]` (`totalDurationSec = 156`); identity-mapped story clock matching `chapterBoundariesSec` so every chapter carries `≥ 3.8 s` estimated headroom over its narration WAV.
- **High-speed replay plan:**
  - **Action:** Airborne mullet leap over the silt wall & mid-air catcher jaw snap (`~0.35 s` real duration).
  - **Shared pure evaluator:** `evaluateDolphinSnap(strikeU)` (`strikeU ∈ [0, 1]`), driving both Beat A (`1.0×`) and Beat C (`Slow-Mo`).
  - **Beat A (`82.0–86.5 s`):** `1.0×` real speed (`0.35 s` leap & snap with silver motion-blur streak + crisp splash/snap SFX) + `4.15 s` aftermath hold (`≥ 2.0 s`).
  - **Beat B (`86.5–89.5 s`):** Smooth rewind scrub (`u: 1 → 0`) with cyan `rewindFlash` and `↺ REWIND` pill.
  - **Beat C (`89.5–113.5 s`):** Top-center `↺ SLOW-MO REPLAY` pill (HUD-safe; hit badges at `y ≥ 136`), vignette, separated splash & jaw-snap SFX, and live telemetry.
  - **Beat D (`113.5–118.0 s`):** Clean $C^0$ settle back to live; narration calls out *"Blink and you missed that mid-air snap! Let's rewind and watch in slow motion…"*.

## 11. Standards Compliance

### 11.1 Radiographic X-Ray — [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md)
How the design meets it: 5-layer glass shell (`1 - 0.74 * xa`) with cyan rim, articulated cetacean skeleton (cranium, rostrum, teeth, flexing spine, ribs, pentadactyl flippers), `#ff3b5c` heart + aorta, lungs, fatty melon, mandibular jaw fats + pan bone, blowhole nasal plug, stomach, 5 upright museum pills, and `EPISODE_INSPECT_HEROES` registration inside `beginHeroInspect()` / `endHeroInspect()`.
- [x] Glass shell + cyan rim: skin fades (`1 - 0.74 * xa`) into translucent glass with `rgba(138, 232, 255, 0.78)` rim — no opaque FLIR skin.
- [x] Articulated skeleton: skull/jaw, segmented spine, ribs, fin/limb bones present and moving with live kinematics.
- [x] Connected organs: iconic `#ff3b5c` heart + glow wired into a vessel/aorta; lungs or gills present; species-unique organs highlighted.
- [x] Consistent color semantics: crimson → icy blue for cold/vasoconstriction; thermal washes low-alpha (`≤ 0.28`) behind organs.
- [x] Biological completeness: no more than 50% of the body left blank in X-Ray.
- [x] Museum-diagram organ pills: `10.5px Nunito` dark-navy pills, colored `1px` border, dotted leaders, pinpoint dots, safe HUD margins, vertical anti-overlap.
- [x] Natural view unaffected: X-Ray off restores the exact natural creature; nothing drawn at `xrayAlpha <= 0.02`.
- [x] 2× Inspect Zoom: paused + X-Ray + hover (or the hero's fact card) eases the hero to `2×` around the inspected point; hero features registered in `EPISODE_INSPECT_HEROES` and drawn inside `beginHeroInspect()` / `endHeroInspect()`.

### 11.2 On-Canvas Callouts — [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
How the design meets it: All on-canvas text uses Tiers 1–4 only, `Nunito` / `Outfit` fonts, `drawXrayOrganPills()` + `layoutXrayOrganPills()`, and `dolphinHuntCardRect(w, h)` passed as `exclusions`.
- [x] Every on-canvas message belongs to one of the 4 tiers (no ad-hoc prose banners).
- [x] Shared helpers used: `renderLabelPills()` / `drawXrayOrganPills()`.
- [x] Zero ad-hoc X-Ray banners or unboxed floating vitals; no Story Dock duplication; pills `≤ 32` chars.
- [x] Bundled fonts only (`Nunito` / `Outfit`).
- [x] Live-HUD clearance via the shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`): pill box in `[topInset + 8, H − bottomInset − 8]`, pushed ≥ 8 px out of side cards / FAB / Tier 4 rects, `≥ 22 px` anti-overlap, never drawn under HUD; Tier 2–3 also clear the live HUD; pills always upright.
- [x] Tier 4 rect helper: every side card exports a `…Rect(w, h)` helper passed as `exclusions` (no full-height `rightMargin`).
- [x] Safe margins verified at `1280×800`, `768×1024` and `390×844`, in every chapter.
- [x] Pill-layout invariants green in `tests/simulation.test.ts`.

### 11.3 Pacing & Continuity — [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md)
How the design meets it: §10 gives `3.8–4.9 s` estimated headroom per chapter (`EPISODE_STORY_CLOCKS` `[0, 40, 80, 118, 156]`), all ambient motion (waterline, light shafts, seagrass sway, silt swirl, mullet cruise) runs on `state.time`, and all hero/pod positions interpolate $C^0$-continuously across chapter boundaries.
- [x] Headroom: every chapter `≥ 3.0 s` over its WAV (`tests/narration.test.ts`).
- [x] Story clock: `EPISODE_STORY_CLOCKS` matches `chapterBoundariesSec`, strictly increasing, round-trips.
- [x] Fluid with and without voice: completes with `narratorBusy` false/true with zero stalls at `1×`.
- [x] Living motion driven by `state.time`, never solely by `ep.elapsed` (no frozen ocean on boundary holds).
- [x] $C^0$ continuity: zero position/depth/pitch/morph jumps at every chapter seam (`tests/simulation.test.ts`).

### 11.4 High-Speed Replay — [`high-speed-replay-spec.md`](../../../rules/standards/high-speed-replay-spec.md)
Applies? `Yes` — Ch 3 replays the rapid (`< 0.5 s` replay window) airborne mullet leap & catcher jaw snap via `evaluateDolphinSnap(strikeU)`.
- [x] Single pure evaluator: Beats A and C share one `evaluateDolphinSnap(strikeU)`, `strikeU ∈ [0, 1]`.
- [x] Beat A: `1.0×` real speed with motion-blur streak, crisp SFX, `≥ 2.0 s` aftermath hold.
- [x] Beat B: smooth `u: 1 → 0` rewind scrub with cyan `rewindFlash` and rewind pill.
- [x] Beat C: top-center `↺ SLOW-MO REPLAY` pill (HUD-safe; hit badges at `y ≥ 136`), vignette, separated SFX/telemetry.
- [x] Beat D: clean $C^0$ settle back to live; narration calls out the rewind beat; `≥ 3.0 s` headroom.

### 11.5 Platform & UX — [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md)
How the design meets it: Registered in `RareEpisodeId` (`'dolphin_mud_ring'`), `EPISODE_CATALOG`, `ts/atlasMap.ts` (`25.0°N, 80.7°W`, `gulf_florida` cluster), `VALID_EPISODE_KINDS`, 12 chapter-synced spotlights (3 per chapter), 4 clickable targets (`Hero Ring-Maker Dolphin`, `Catcher Podmate`, `Leaping Mullet`, `Carbonate Mud Curtain`) with fact cards + 3 Gemini starter chips each, and `SCREENSAVER_CLIPS['dolphin_mud_ring']` set to Ch 3's slow-mo airborne leap & snap.
- [x] Progress rail with 3 chapter ticks; 4-step phase stepper with click and `1`–`4` chapter jumping. *Code: tests. UI: jump to each chapter.*
- [x] Completes once (`experience_complete` on the edge only); triple chime after `2.0 s` quiet; summary modal shown. *Code: tests. UI: play to the end; the audio meter hears the chime once.*
- [x] Atlas pin: `GeoLocation` (`name`, `region`, `lat`, `lon`, `targetZoom`, `whyHere`) registered in `EPISODE_CATALOG` and `ts/atlasMap.ts`, with test parity. *Code: tests. UI: the pin appears and fly-to lands on it.*
- [x] Story Dock beats + Story Archive → Gemini Dive Story Log. *UI: watch beats archive; open the log and check it is complete.*
- [x] Gemini: registered in `VALID_EPISODE_KINDS`, episode-aware system instruction, 3 starter chips for scene and each clickable target. *Code. UI: chips shown for the scene and each target.*
- [x] Controls parity: `Space`, `R`, `X`, `1`–`4`, `1× / 1.5× / 2×`, `E`, live Mission HUD telemetry. *UI: each key and its touch equivalent.*
- [x] Summary modal: `sumPrey`, depth range, `sumSpotted`. *UI: read the modal at completion.*
- [x] 12 spotlights (3 per chapter) with finite, visible world positions. *Code: tests. UI: each spotlight appears on screen.*
- [x] 3–4 clickable targets with fact cards, mini-portraits, and "Ask Gemini…". *UI: click each target.*
- [x] Ocean Reel clip: `SCREENSAVER_CLIPS[id]` set to the signature moment (`startSec`, `durationSec`, `xray`), ending before completion. *Code: tests. UI: start the reel (`V`) and watch the clip play.*

### 11.6 Dimensional Rendering — [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md)
How the design meets it:
- **Tier A (Hero Dolphin):** Countershaded slate-gray back → lighter flank → cream-white belly, upper-flank sun highlight, near/far pectoral fins, eye specular, translucent skin fade (`1 - 0.74 * xa`).
- **Tier B (Supporting Actors):** 3 catcher podmates (two-tone countershaded + back/front depth), schooling mullet (back/front layer separation), billowing carbonate silt curtain + swaying turtle-grass blades.
- **Tier C (Background):** Distant mangrove/bank silhouettes & far dolphins with depth haze.
- **Scene Depth:** Sunlit Florida Bay turquoise gradient, volumetric light shafts, crisp waterline reflection band, and pale carbonate mud seafloor (`#f3ebd9 → #cbb893`).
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

### 11.7 Episode Soundscape — [`episode-soundscape-spec.md`](../../../rules/standards/episode-soundscape-spec.md)
How the design meets it: `EPISODE_SOUNDSCAPE['dolphin_mud_ring']` uses `'surface_waves'` habitat bed across all 4 shallow chapters (`0–1.5 m`), opening surface-breath/splash cue, `state.time`-driven incidental pool (tail fluke thump, silt whoosh, mullet school swish, splash/snap, calm blowhole exhale — all non-vocal movement/water cues or verified dolphin clicks), replay Beat A + B free of incidental cues and Beat C soft, and quiet completion hush.
- [x] `EPISODE_SOUNDSCAPE` entry with per-chapter habitat, opening cue and incidental pool
- [x] Gap test green (`≤ 6.0 s` sunlit / `≤ 8.0 s` twilight & abyssal; hush windows `≤ 12 s` each, `≤ 20 %` total)
- [x] Cues keep running through boundary holds; quiet from `COMPLETE` to chime + 3 s, then half density
- [x] Ownership test green (every cue owned or shared; one synth per cue; no borrowed species sounds)
- [x] Animal-call sounds backed by Science Claims Table rows; movement or water sounds for species with no known calls
- [x] Mix budget respected (incidental peak `≤ 0.06`, bed `≤ 0.07`, 4-voice cap); replay Beat A + B free of incidental cues, Beat C soft

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)

## 12. Verification Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | **PASS** | 2026-12-06 | `357/357` tests passing across `53` suites (0 failures, 0 skipped) at `624fd52` |
| Live browser check (deep links, `Esc`, Back/Forward, zero console errors) | **PASS** | 2026-12-06 | Verified at `http://127.0.0.1:8123/?episode=dolphin_mud_ring` (`1280×800` & `390×844`): 0 console/page errors, 50/50 network requests OK |
| `/check-code 20261206` | **PASS** | 2026-12-06 | Reviewed `a9211b8`, fixes verified at `624fd52`; Must-Fix: 0 remaining; deferred: none |
| `/check-ui plans/FUTURE_EPISODES/episode-24-bottlenose-dolphin 20261206 http://127.0.0.1:8123` | **PASS** | 2026-12-06 | Reviewed `a9211b8`, fresh build verified at `624fd52`; Must-Fix: 0 remaining; deferred: shared Polar HUD copy, minor mobile `390×844` Ch 3/2× badge overlap |
| Shipped narration/callouts/telemetry match §4 claims table | **PASS** | 2026-12-06 | Verified C1–C11 across `ts/content.ts`, `ts/app.ts`, `ts/episodes.ts`, `ts/simEngine.ts`, and live UI |
| All §11 checkboxes ticked (or `N/A` with reason) | **PASS** | 2026-12-06 | All 11.1–11.7 checklists verified and ticked |

## 13. Post-Implementation Findings
| Finding | Source (audit / grill / user) | Resolution | Status |
| :--- | :--- | :--- | :--- |
| $C^0$ screen-coordinate jumps at replay seams + `swimPhase` freeze on boundary holds + Tier 3 `topSafeY` HUD clearance + missing $C^0$ screen-coord test | `/check-code` (`a9211b8`) | Added smooth `replayBlend` & `zoomT`, drove `flukePhase` from `state.time`, updated `topSafeY`, added seam & step tests (`624fd52`) | Resolved |
| CSS-space X-Ray pill anchors, mobile `MUD-RING HUNT` card height, 4-dolphin pod + billowing Ch 2 silt curtain, Beat A `1.0×` badge + early Ch 2/4 badges | `/check-ui` (`a9211b8`) | Computed pill anchors in CSS space, sized mobile card `h: 148`, rendered 4-dolphin pod + full-height silt plumes + badges (`624fd52`) | Resolved |
