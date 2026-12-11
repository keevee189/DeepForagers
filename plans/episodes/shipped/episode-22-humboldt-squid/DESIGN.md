# Episode 22: Humboldt Squid (*Dosidicus gigas*) — "The Red Devil's Double Life"

> **How to use this template:** Copy to `plans/episodes/<slug>/DESIGN.md` at the start of Stage 1a. This file is the **single source of truth** for the feature: Stage 2 implements exactly what it specifies, verification checks against it, and archival requires it to be complete. Fill each Part only during its own sub-step (see `AGENTS.md`); leave later Parts as `_Pending (1b)_` / `_Pending (1c)_`.
>
> **Links:** Standard links below resolve from `plans/episodes/<slug>/DESIGN.md` (where copies live), not from this template file.
>
> **Standards mirror rule:** Part C §11 repeats the checklists of every file in `rules/standards/`. The standard files are authoritative: if a standard is added or changed, update this template in the same change. If a mirror line and its standard disagree, the standard wins.

## Status & Sign-Off Log

| Gate | Status | Signed off by / date | User's words | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1a — Concept & Science | **Approved** | User, 2026-12-04 | "Spec approved" (in reply to "Do the 1a–1c drafts, including the new escape, get your approval?") | Drafted under delegation, then reviewed by the user; Ch4 escape added at the user's request (Q6); `storyboard.svg` approved |
| 1b — Storyboard Preview | **Approved** | User, 2026-12-04 | "Spec approved" (same reply, covering 1a–1c) | User viewed `preview.html` in the Browser pane; commit `d9f8bfc` (draft) + `8a8b0a2` (Ch4 escape) |
| 1c — Production Spec (Phase 1 complete) | **Approved** | User, 2026-12-04 | "Spec approved" | Phase 1 complete. Stage 2 starts only on an explicit go-ahead ("Implement `episode-22-humboldt-squid`") |
| Stage 2 — Implemented (Phase 2) | **Implemented** | Agent, 2026-12-04 | "Implementation can begin!" | Implemented on branch `20261204-episode-22-humboldt-squid` |
| Archival | **Archived** | User, 2026-12-04 | "lets archive and push everthing to origin" | Archived to `plans/episodes/shipped/episode-22-humboldt-squid/` |

- **Slug:** `episode-22-humboldt-squid` · **Branch:** `20261204-episode-22-humboldt-squid` (cut from `20261204`, built in worktree `.claude/worktrees/ep22-humboldt` so the parallel Episode 21 octopus draft is untouched)
- **Files in this folder:** `DESIGN.md` · `storyboard.svg` (after 1a) · `preview.html` (after 1b)

## Decision Log
Read this first when resuming. One line per decision. A logged decision is reopened only if the user reopens it, or if new evidence (e.g., an adversarial verdict) contradicts it — then flag it to the user; never change it silently.

| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-04 | Pre-1a (user) | Humboldt squid chosen as the next "two-worlds" hero; build Stage 1a → 1c in one run with agent defaults while the user is away | Colossal squid first (Stories from the Deep); Giant Pacific Octopus (now Ep 21 in another session) | User: "can you get started with the episode design and preview generation phase … choose the one that you would have recommended as default" |
| 2026-12-04 | Pre-1a (agent default, user-approved plan) | Build as a **Rare Ocean Episode**, not a Hero Diver | Hero Diver with typical/deep/sleep modes | Squid sleep is unknown; a Hero Diver sleep mode would be invented. An episode can still tell the full surface↔deep loop |
| 2026-12-04 | Pre-1a (agent) | Episode number **22** | 21 | Ep 21 is taken by the Giant Pacific Octopus draft on branch `20261204-episode-21-giant-pacific-octopus` |
| 2026-12-04 | 1a (research) | Split the two signalling behaviours by place: **backlit glowing patterns in the deep** (Ch1, Burford & Robison 2020, ROV at 266–848 m) and **red-white flashing near the surface** (Ch3, Rosen et al. 2015, Crittercam ≤ 70 m) | One generic "flash mob" at the surface | That is where each was actually recorded; merging them would misplace the science |
| 2026-12-04 | 1a (first principles) | Ch4 twist: the low-oxygen refuge works against **gill-breathing** hunters (tuna, sharks, billfish) but **not** against the **air-breathing sperm whale**, which carries its own oxygen and dives to the squid's daytime depths (Davis et al. 2007) | "Safe house" with no catch; a shown predation kill | Truthful (a refuge is relative), creates a crossover with the sperm whale diver, and stays kid-safe: the squid slips away into the dark, no kill shown |
| 2026-12-04 | 1a (Q1, agent default) | Pin the episode in the **Gulf of California off Santa Rosalía** (~27.3°N, 112.2°W) | Monterey Bay / California Current; Peru | Tagging (Gilly 2006), Crittercam flashing (Rosen 2015) and sperm-whale overlap (Davis 2007) were all recorded there; the deep-glow work (Burford 2020) is off California but is anatomical (species-wide), so it transfers with hedged wording |
| 2026-12-04 | 1a (Q2, agent default) | Differentiate from Ep 20 Sailfish by **darkness + oxygen + light made by the body**: no daylight pack ball, no turn-taking claim; the replay is a **tentacle shot at one lanternfish** | Pack-hunt framing; coordinated-hunting claims | "Cooperative hunting" is unproven (C9 hedge); the sailfish already owns daylight teamwork |
| 2026-12-04 | 1a (Q3, agent default) | Oxygen gauge on the HUD is a **qualitative trend bar** (High → Very low), no percentage | `~10% O₂` number on the HUD | Oxygen figures vary by site and study (C4 hedge); Low/Medium claims never become HUD numbers |
| 2026-12-04 | 1a (Q4, agent default) | Myth-bust "man-eating red devil" as the **Ch4 closing fact card** with respectful wording | Open with it; skip it | Kids hear the nickname; the truth (mostly shy, beak still demands respect) is a good closer (C14) |
| 2026-12-04 | 1a (Q5, agent default) | Tentacle-strike replay **duration stylized** (no number on screen) | Show "20–40 ms" | Strike kinematics are measured in a related squid, not *Dosidicus* (C11) |
| 2026-12-04 | 1a (adversarial) | Apply verdicts: C6, C7, C14, C15 hedged; C4/C12 citations fixed; C17 pill "copper blood"; Ch4 low-oxygen as a gradient, tuna lingers (no wall) | Keep "turn signals", "mostly shy", "boundary" wording | Reviewer: weakened, none refuted |
| 2026-12-04 | 1b (agent) | Ch3 flashing neighbours placed beside the action (desktop) and higher on phones; Tier 4 "Squid Card" = qualitative O₂ trend + depth band + catch count | Neighbours under the Tier 4 / Story card | Found in the browser check (Tier 4 card and phone Story card covered them) |
| 2026-12-04 | 1c (agent) | Episode id `humboldt_squid_double_life`; story clock `[0,32,58,94,126]`; standalone Atlas pin at 27.3°N, 112.2°W; `recommendedDiver: 'whale'` | Pin inside a cluster; 24 s chapters | Narration needs ≥ 3 s headroom; registry lookups showed no cluster covers the Gulf of California |
| 2026-12-04 | 1c (agent) | X-Ray vessels use the spec's violet-blue variant, with saturation tied to O₂ (pale when deoxygenated) | Canonical crimson aorta | Hemocyanin is blue only when oxygenated (C17); stays within x-ray-spec colour semantics |
| 2026-12-04 | 1c (agent) | Added C19 (sperm whale clicks) for the Ch4 whale sound | Silent whale | Soundscape spec: animal calls need a claims row |
| 2026-12-04 | 1a reopened (user) | Rework Ch4 into **"Dawn Dive — The Escape"**: the squid escapes a sperm whale (feels the water push at the last moment → ink that doesn't fool sonar → one huge jet and turn → miss). Escape at **real speed only** (no second replay). Supersedes "whale shown, no hunt" | Add a 5th chapter; escape in Ch1; a second slow-mo replay; long-range sensing of the whale's clicks | User: "may be we should also design a chapter where our hero fortunately escapes from a bull by out smarting/out sensing him?" → agreed plan; "Yes please". The platform standard needs exactly 4 chapters; squid probably can't hear sperm whale clicks (C21) |
| 2026-12-04 | 1a (adversarial, escape) | Warning = last-second near-field water push; glow visual only; "one huge jet" not "fastest"; escape hedged ("scientists think some squid escape like this") | Long build-up of sensing; "out-sensing" by hearing; numbers for warning range or jet speed | Second reviewer: C20, C21, C24, C25 weakened, none refuted |
| 2026-12-04 | 1c (rework) | Ch4 grows to 39 s; story clock `[0,32,58,94,133]`; Tier 3 badges `Water push!` / `Ink + jet!` / `Missed!`; the sperm whale moves from Tier C to **Tier B** (it is now part of the action) | Keep 32 s Ch4 | New narration is 46 words (est. 35.4 s); keeps ≥ 3 s headroom |
| 2026-12-04 | Sign-off (user) | 1a, 1b and 1c approved together ("Spec approved"), replacing the earlier "auto-advanced" status | Separate sign-off per gate | The user was asked to approve the 1a–1c drafts as one set and answered "Spec approved" |
| 2026-12-04 | Post-archive fix (user) | **Reopens the 1c pin decision:** the Santa Rosalía pin joins the Atlas **Pacific Coast of North America** cluster (id `california_current`) instead of staying standalone. Coordinates are unchanged. See [`plans/features/shipped/atlas-pacific-coast-cluster/DESIGN.md`](../../../features/shipped/atlas-pacific-coast-cluster/DESIGN.md) | Standalone pin; collision-avoidance nudging | Measured: the pin sat under the California orb (42 px apart at desktop, 26 px at mid width; needs ≥ 54 px). User approved the fix ("Fix spec approved") |

---

# Part A — Concept & Science (Stage 1a)

## 1. Hook & Logline
- **Scientific hook:** Every day the Humboldt squid sinks into a band of deep water so low in oxygen that most big fish can't stay there, and it simply turns its own body's energy use down and waits it out. Every night it rises to the surface to hunt. In the dark it talks to other squid with skin patterns that it can light up from inside, and near the surface it flashes red-white-red to its neighbours.
- **Logline:** *"By day it hides where the ocean runs out of air; by night it lights itself up and hunts at the surface — the squid that lives two lives."*
- **Location & depth band:** Gulf of California, off Santa Rosalía, Baja California Sur, Mexico · `~0–400 m` (night: mostly upper ~50 m; day: mostly below ~250 m) · estimated runtime `~110–120 s` (set by narration in 1c).

## 2. Four-Chapter Outline
| Ch | Title | What happens on screen | What the viewer learns | Signature visual |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **The Breathless Basement** | Daytime, ~300 m. Murky blue-grey twilight water, marine snow. The hero squid hangs almost still, mantle barely pulsing; the **oxygen trend bar** sits at "Very low". Two neighbour squid nearby show **faintly glowing skin patterns** (backlit); one flashes a stripe pattern and the other steers aside instead of colliding over a lanternfish. | It lives by day in a low-oxygen layer and slows its energy use way down (C3, C4). Its whole body can glow from inside, lighting its skin patterns so other squid can read them in the dark (C6). | A dim squid whose skin pattern glows softly like a screen in the dark |
| 2 | **The Rise** | Dusk. The hero and a loose group jet upward in pulses (mantle squeeze → body shoots forward → fins steady it). A loose column of **lanternfish** rises at the same time (their belly lights twinkle). The depth meter races up, the water shifts from murky blue to night-black with stars above the waterline; the oxygen bar climbs to "High". Skin **flickers** in rippling waves. | Every evening squid rise toward the surface, at the same time as the lanternfish they eat (C3, C8); squid swim by jet propulsion (C10); rippling "flicker" may be camouflage (C7). | A diagonal column of glittering lanternfish and jetting squid racing toward a starry surface |
| 3 | **Flash & Strike** | Night, upper ~30 m. Squid nearby **flash red-white-red**. **High-speed replay:** Beat A real-speed — two long tentacles shoot out and the lanternfish is just *gone*; Beat B rewind; Beat C slow-mo — tentacles stretch, the clubs' toothed sucker rings grip, the arms pull the fish to the **beak**. | Flashing shows up when other squid are near and is thought to be a signal (C5). The tentacles shoot out and grip with suckers ringed with tiny teeth (C11, C12). The beak is rock-hard at the tip and soft at the base (C13). | Slow-mo of two tentacles snapping shut on a glowing lanternfish under the `↺ SLOW-MO REPLAY` pill |
| 4 | **Dawn Dive — The Escape** | First light. The hero sinks back down; the oxygen bar falls; a **tuna** follows a little way, then lingers higher as the oxygen fades. In the dark, a **sperm whale** closes in (regular clicks; plankton sparkles where its head pushes the water). **At the last moment** a push of water reaches the squid (ripple rings — water movement, not sound). It squirts **ink** (the whale swims straight through it), then fires **one huge jet** and turns sharply. The whale's jaw closes on ink: **Missed!** The squid dims and fades into the dark. Closing fact card: the "red devil" myth. | The low-oxygen layer may shelter it from fish hunters (C15), but not from an air-breathing whale (C16). Squid probably can't hear the whale's high clicks (C21); they feel moving water up close (C20). Ink hides from eyes, not from sonar (C22, C23). The giant-nerve jet is its big escape (C18, C25). Nobody has filmed this escape; scientists think some squid get away like this. | The whale's jaw closing on an empty ink cloud while the squid jets away into the dark |

## 3. Differentiation
Closest existing episodes: **Episode 20 — Sailfish**, **Episode 15 — Giant Australian Cuttlefish**, **Episode 13 — Swordfish**.

| Dimension | This feature (Humboldt Squid) | Closest: Ep 20 Sailfish | Closest: Ep 15 Giant Cuttlefish | Closest: Ep 13 Swordfish |
| :--- | :--- | :--- | :--- | :--- |
| Core behavior / phenomenon | **Two lives**: daily commute between a **low-oxygen deep refuge** (energy turned down) and a **night surface hunt**; body-made light for signalling | Stealth bill + turn-taking pack hunt at a sardine ball | Camouflage and hypnotic skin display on a reef | Eye heater gives warm-eye vision in the cold dark |
| Habitat & depth band | Gulf of California, `0–~400 m`, a **full day-night loop**: twilight deep → dusk column → night surface → dawn dive | Turquoise Caribbean surface, `0–5 m`, daylight | Sunlit kelp reef, `2–8 m` | Dawn descent to ~`500 m`, near-black |
| X-Ray story (star organs/structures) | **Three hearts + blue blood**, **hard-to-soft beak**, **giant nerve fibre** firing the jet, **body photophores** under the skin | Bill + one-side-worn teeth; sail fin rays | Cuttlebone buoyancy, chromatophore skin, first invertebrate X-Ray | Eye heater, rete, warm brain |
| Signature on-screen moment | The oxygen bar plunging as the squid sinks, then the **last-second escape from a sperm whale**: water push felt, ink that can't fool sonar, one huge jet, the whale's jaw closing on ink | Bill resting inside a calm school; Lefties & Righties | Hypnotic passing-cloud skin waves | Cold-eye stutter vs warm-eye bullet-time |
| High-speed replay use | **Yes**: tentacle shot at a single lanternfish, at night, slow-mo shows toothed sucker rings and the beak hand-off | Yes: sideways bill slash through sardines, daylight | Yes: 20 ms tentacle harpoon on a fish | Exempt |

**Verdict:** The core story (oxygen, a daily two-world commute, light made by the body) is new to the catalog. **Two overlaps to watch:** (1) the **cuttlefish** already has a tentacle-strike replay and colour-changing skin — Humboldt's replay must look different (night, open water, glowing prey, a beak hand-off) and its skin story is *signalling in the dark*, not camouflage on a reef; (2) the **sailfish** owns group hunting — so this episode makes **no** teamwork claim. Decided by agent default as Q2; **the user should confirm** the cuttlefish-replay distinction (§6 Q2).

## 4. Science Claims Table
Every factual claim that reaches the screen (narration, callouts, fact cards, on-screen numbers).

| # | Claim | Where used | Source (author, year, venue / URL) | Confidence (H/M/L) | Adversarial verdict (Holds / Weakened / Refuted) | Decision (Use / Hedge / Cut) | Approved wording |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| C1 | Adults reach up to ~1.2 m mantle length and ~50 kg (some fishery records a bit larger) | Fact card; hero scale | Nigmatullin et al. 2001, *Fisheries Research* 54:9–19 (via [FAO](https://fao.org/4/i1920e/i1920e07.pdf), [ADW](https://animaldiversity.org/accounts/Dosidicus_gigas)) | H | Holds | Use | "Big adults can grow over a metre long (body only, not counting arms) and weigh about as much as a 10-year-old child." Fact card only; no HUD number. |
| C2 | Lives about 1 year; the largest may live ~2 years | Ch4 narration / fact card | Nigmatullin et al. 2001 (secondary citations, see C1) | M | Holds (ages from statolith growth rings) | Use | "Most live only about a year; the biggest may reach two." |
| C3 | Daily vertical migration in the Gulf of California: most daylight hours deeper than ~250 m, near/within the oxygen-minimum layer; moves to near-surface water at dusk; stays of up to 6 h in hypoxic water below 300 m recorded | Ch1–2, Ch4 narration; depth telemetry band | Gilly et al. 2006, *MEPS* 324:1–17 ([int-res](https://int-res.com/abstracts/meps/v324/p1-17)) | H | Holds with caveats (8 tagged squid > 75 cm, Santa Rosalía, autumn; they also dive back down at night; max depth unverified) | Use | "By day it mostly stays deeper than 250 metres, where there is very little oxygen, and rises toward the surface after sunset." HUD depth bands only (`~300 m`, `~20 m`); never a max depth. |
| C4 | In low oxygen it **turns its energy use down** (lab: total energy demand suppressed by roughly a third to a half at 1% O₂) | Ch1 narration; oxygen trend bar (qualitative only) | Seibel et al. 2014, *J Exp Biol* 217(14):2555–2568, doi:10.1242/jeb.100487 ([record](https://epic.awi.de/id/eprint/36014/)); Rosa & Seibel 2008, *PNAS* ([PMC2634909](https://pmc.ncbi.nlm.nih.gov/articles/PMC2634909)) | M | Holds (lab respirometry only); the low-oxygen layer is also a feeding area, not only rest | Hedge | "In lab tests, these squid turned their body's energy use down by about a third to a half when oxygen ran low." Never a % on the HUD. |
| C5 | Near the surface, squid flash red-white-red ("flashing"), almost always when other squid are in view; thought to be a signal between squid | Ch3 visual + narration | Rosen et al. 2015, *J Exp Biol* 218:265–275 ([JEB](https://cob.silverchair.com/jeb/article/218/2/265/14301/Chromogenic-behaviors-of-the-Humboldt-squid)) | H (observation) / M (function) | Holds (~2–4 flashes/s, almost always with other squid in view; function inferred; recorded in the upper ~70 m with squid-borne cameras) | Use (observation) / Hedge (function) | "Near other squid, it flashes red-white-red, a few times a second. Scientists think it's a message to its neighbours." |
| C6 | Tiny light organs (photophores) throughout the muscle can make the whole body glow, **backlighting** the skin's pigment patterns so they can be seen in the dark; squid foraging at depth appeared to avoid competing for the same prey (like "turn signals") | Ch1 visual + narration; X-Ray pill | Burford & Robison 2020, *PNAS* 117 (doi:10.1073/pnas.1920875117; [PMC7165453](https://pmc.ncbi.nlm.nih.gov/articles/PMC7165453)) — ROV video at ~266–848 m off California; backlighting supported by anatomy, not filmed directly | M | Weakened (California Current, not the Gulf; backlighting proposed from 4 specimens, not filmed; "turn signals" is press wording) | Hedge | "Its body is packed with tiny light organs. Scientists think the glow may light up its skin patterns so other squid can read them in the dark." No "turn signal" claim. |
| C7 | "Flickering": rippling waves across the skin when not flashing; may act as camouflage that mimics rippling sunlight | Ch2 visual only (+ optional hedged line) | Rosen et al. 2015 | M (function L) | Weakened (function is a hypothesis) | Hedge (visual only) | No narration by default. Optional: "Ripples of colour often wash over its skin. They might help it blend in." |
| C8 | Lanternfish also rise toward the surface at night; in the Gulf of California large Humboldt squid eat mostly small midwater fish, mainly lanternfish | Ch2–3 narration; prey choice | Markaida & Sosa-Nishizaki 2003, *JMBA UK* 83:507–522 (via [CalCOFI 2008](https://calcofi.org/downloads/publications/calcofireports/v49/Vol_49_Markaida_web.pdf)); lanternfish diel migration: textbook | H (DVM) / M (diet share) | Holds (lanternfish in ~70% of Gulf stomachs; full text not checked) | Use | "In the Gulf of California, its main food is small glowing lanternfish." Rising: "lanternfish rise at the same time" — never "together". |
| C9 | Humboldt squid travel and feed in groups (shoals) | Ch2–3 visuals | Gilly et al. 2006; Burford & Robison 2020 | H (groups) / L (coordinated hunting) | Holds (groups) / coordinated hunting Low | Use (groups only) | "It often travels in large groups." No teamwork claim. |
| C10 | Squid swim by jet propulsion: the mantle squeezes water out through the funnel; fins help steer and stabilise | Ch2 narration / visual | General cephalopod biology (textbook) | H | Holds | Use | "It swims like a jet: it squeezes water out of a tube, and its fins help steer." |
| C11 | Two long tentacles shoot out to grab prey in a split second (in a related squid, tentacles stretch ~50–80% in 20–40 ms); the arms then pull the prey to the beak | Ch3 replay | Kier & van Leeuwen 1997, *J Exp Biol* 200:41 (*Doryteuthis pealeii*); [PMC6945192](https://pmc.ncbi.nlm.nih.gov/articles/PMC6945192) | H (general) / M (applies to *Dosidicus*) | Holds as a hedge (no *Dosidicus* strike data) | Hedge | "Two long tentacles shoot out in a split second, then the arms pull the prey to the beak." No ms number. |
| C12 | Humboldt squid suckers are lined with rings of sharp, tooth-like points (made of a protein called suckerin) | Ch3 slow-mo; X-Ray / fact card | [UTMSI "Suckerin"](https://utmsi.utexas.edu/science-and-the-sea/radio-program/suckerin/); Miserez et al. 2009, *Adv Mater* 21:401 (sucker-ring tooth structure, *Dosidicus*); name "suckerin": Guerette et al. 2013, *Nature Biotechnology* 31:908 | H | Holds (claim) / citation corrected | Use | "Its suckers have rings of tiny sharp teeth, made of a tough protein called suckerin." |
| C13 | The beak is very hard at the tip and gets ~100× softer toward the base where it meets soft tissue, so the squid doesn't cut itself | Ch3 X-Ray pill + narration | Miserez et al. 2008, *Science* 319:1816–1819 ([UCSB](https://news.ucsb.edu/2008/012392/scientists-find-squid-beak-both-hard-and-soft-making-it-material-engineers-want-copy)) | H | Holds ("so it doesn't cut itself" softened to "helps") | Use | "The beak tip is super hard, but it gets about 100 times softer toward the base, which helps it sit safely in soft flesh." |
| C14 | **Myth-bust:** the "man-eating red devil" reputation is exaggerated; scientists who dive with them describe them as mostly shy, though they are powerful and their beak can injure | Ch4 closing fact card | Seibel, URI news 2009 ([URI](https://www.uri.edu/news/2009/07/uri-researcher-sheds-light-on-man-eating-squid-finds-them-timid-non-threatening/)); [LiveScience](https://www.livescience.com/7814-jumbo-squid-scare-californians-man-eaters.html) | M | Weakened ("mostly shy" overstated; they grab gear) | Hedge | Fact card: "Myth: 'man-eating red devil.' Truth: no evidence they hunt people, and many divers find them cautious. But they're strong and grab at gear, so scientists dive with care." |
| C15 | The low-oxygen layer probably works as a hiding place from fish predators such as tuna, billfish and sharks, which can't stay long in low-oxygen water | Ch4 narration + tuna turn-back visual | Stewart et al. 2013 / Field (via [SciAm](https://www.scientificamerican.com/article/humboldt-squid-expansion)); Gilly et al. 2006 | M | Weakened (hypothesis; bigeye tuna and swordfish dip into it briefly) | Hedge | "Few big hunting fish can stay long in this low-oxygen water, so it may be a safer place to spend the day." Visual: oxygen fades as a gradient; tuna lingers higher, no hard wall. |
| C16 | Sperm whales in the Gulf of California dive mostly to 200–500 m, matching the squid's daytime depths, consistent with feeding on them there | Ch4 narration + whale silhouette | Davis et al. 2007, *MEPS* 333:291–302 ([ScienceDaily](https://www.sciencedaily.com/releases/2007/03/070308220550.htm)) — 5 whales, 3 squid tagged | M | Holds with caveat (5 whales, 3 squid; depth overlap, not observed feeding; diet studies support squid as main prey) | Hedge | "Sperm whales here dive to the same depths where the squid spend the day. Scientists think that's where they hunt them." |
| C17 | Three hearts (two pump blood through the gills, one to the body) and blue, copper-based blood (hemocyanin) | X-Ray pills, fact card | General cephalopod anatomy (textbook; e.g., Wells 1983) | H | Holds (blood is blue only when carrying oxygen) | Use | "It has three hearts and copper-based blood that turns blue when it carries oxygen." Pill: `3 hearts • copper blood`. |
| C18 | A giant nerve fibre (giant axon) fires the fast escape jet | X-Ray pill | Squid giant-axon system (Hodgkin & Huxley; Gilly lab work on *Dosidicus*, [SciAm blog](https://www.scientificamerican.com/blog/expeditions/squid-studies-escape-and-impairment/)) | H (squid) / M (*Dosidicus* detail) | Holds | Use | "Giant nerve fibres fire its fastest escape jets." |
| C19 | Sperm whales make regular echolocation clicks while searching for prey at depth | Ch4 sound only | Watwood et al. 2006, *J Anim Ecol* 75:814 | H | Spot-checked in 1c (added after the 1a adversarial pass) | Use | No narration; regular clicks only (no "creak" unless a hunt is shown) |
| C20 | Squid have rows of tiny hair cells on the head and arms that feel moving water, like a fish's lateral line; it works only at close range (a few body lengths) | Ch4 narration ("a last-second push of water") + ripple visual | Budelmann & Bleckmann 1988, *J Comp Physiol A* 163:1–5 (*Sepia*, *Lolliguncula*); York & Bartol 2014/2016 (*Lolliguncula brevis*: removing it lowered escape success) ([SICB](https://sicb.org/abstracts/the-role-of-the-lateral-line-analogue-and-vision-in-predator-evasion-for-brief-squid-lolliguncula-brevis-)) | M (*Dosidicus* not examined) | Weakened (inferred for *Dosidicus*; near-field only; in the dark it works worse) | Hedge | "Like their relatives, it probably feels moving water with tiny hair cells. A last-second push of water can warn it." Never long-range tracking; warning ≈ a moment. |
| C21 | Squid hear only low-pitched sound (~30–500 Hz in a studied squid); squid didn't react to intense toothed-whale clicks in playbacks; sperm whale clicks are mostly high-pitched | Ch4 fact card; no ripple drawn from the clicks | Mooney et al. 2010, *J Exp Biol* 213:3748; Wilson et al. 2007, *Biol Lett* 3:225 (*Loligo pealeii*); Møhl et al. 2003, *JASA* | M | Weakened ("can't hear" too absolute: clicks are broadband with some low energy; species differ) | Hedge | "Squid hear only deep, low sounds. Most of the whale's clicking is too high-pitched for them, so they probably can't hear it coming." |
| C22 | Humboldt squid squirt clouds of dark ink | Ch4 visual | [Bush, UCMP field notes](https://ucmp.berkeley.edu/science/profiles/bush_0704c.php); [Smithsonian Ocean](https://ocean.si.edu/node/108983) | H | Holds | Use | "Humboldt squid can squirt clouds of dark ink." |
| C23 | Ink is a screen for eyes; a whale hunting by echolocation is probably not fooled by it | Ch4 narration ("Ink probably can't fool sonar") + whale swims through the cloud | First-principles inference (ink is melanin in mucus; sound passes through); no direct study found | L–M | Holds as inference; also weak visually in dim light at depth | Hedge | "Ink hides a squid from eyes, but this whale hunts with sound, so ink probably doesn't help here." |
| C24 | Moving through the water, big animals make glowing plankton sparkle; big-eyed squid *might* see that glow | Ch4 visual only (sparkles around the whale's head); no narration | Nilsson et al. 2012, *Current Biology* (giant/colossal squid, below ~600 m) | L (for Humboldt at 200–400 m) | Weakened (modelled for giant eyes in darker water) | Hedge (visual only) | No narration. The sparkle is shown as a real phenomenon; the squid is **not** shown reacting to it. |
| C25 | The giant-nerve jet is the squid's big escape move; whales catch many squid, but chases can be long and some squid probably get away | Ch4 narration ("One huge jet… Missed! Scientists think some squid escape like this") | Squid giant-axon system (C18); Fais et al. 2016, *Sci Rep* 6:28562 (sperm whale chases); no *Dosidicus* escape speed or whale capture-rate data | M (jet) / L (escape odds) | Weakened (no species data; low oxygen may limit the jet) | Hedge | "One huge jet, a sharp turn. Missed! Scientists think some squid escape like this." No "fastest", no speeds or odds on screen. |

- **Rules:** `To verify` blocks sign-off · Low confidence = hedged narration only, never telemetry/HUD numbers · Myths only as explicit myth-busting.
- **Adversarial check record (C20–C25, escape rework):** 2026-12-04, second independent skeptical reviewer subagent with web research. **No claim refuted;** C20, C21, C24, C25 weakened; C23 holds only as an inference. **Changed:** the warning is a last-second flinch (near-field), not tracking; no sound waves drawn reaching the squid; the glow is visual only and the squid is not shown reacting to it; "fastest jet" → "one huge jet"; the escape is framed as "scientists think some squid escape like this". Not re-checked by the reviewer: Nilsson 2012 depth/eye figures and other squids' hearing ranges (kept as hedges, no numbers on screen).
- **Adversarial check record:** 2026-12-04. Independent skeptical reviewer subagent with web research, told to refute every row; read Burford & Robison 2020 in full (PMC), others via abstracts and secondary sources (int-res blocked; Rosen 2015 and Markaida 2003 full texts not opened). **No claim refuted.** **Changed:** C4 and C12 citations corrected (wrong PDF; "suckerin" naming paper); C6 weakened (California Current, backlighting proposed not filmed, no "turn signals") → hedged; C7, C14, C15 weakened → hedged; C13 causal wording softened; C17 "blue only when oxygenated" → pill reads "copper blood". **Outline fixes:** Ch1 neighbours' glow narrated as "scientists think", deep layer also shown as a feeding place; Ch2 "rise at the same time", not "together", stars only above the waterline; Ch4 low-oxygen shown as a gradient with the tuna lingering higher, not a wall; no "bright red" at depth. **Open check for Stage 2:** Rosen 2015's day/night split for flashing; Ch3 stays "night, upper water" since feeding near the surface at night is C3-supported, and flashing was recorded in the upper ~70 m.

## 5. Storyboard Thumbnails
- Inline SVG strip drafted 2026-12-04 (v1); saved as [`storyboard.svg`](./storyboard.svg); approved by the user 2026-12-04 ("Spec approved").
- Palette:
  - Ch1 twilight deep: water `#0f2a3d` → `#0a1e2e` → `#06121d`; marine snow `#cbd5e1` @ 25–40% α; squid body `#7f1d1d` / `#b91c1c` dimmed; backlit glow `#fda4af` @ ~30% α
  - Ch2 dusk: house sunlit sky dimmed to dusk `#334e68` → `#e2a76f` horizon; water `#123b52` → `#0a2236`; lanternfish photophores `#7dd3fc` / `#e0f2fe`
  - Ch3 night surface: sky `#0b1220` with stars; waterline band `#1e3a5f` (moonlight); water `#071a2b` → `#030c16`; flashing `#dc2626` ↔ `#fde8e8`
  - Ch4 dawn: sky `#9fb7cf` → `#f3d9b1`; water `#1a5d78` → `#0f2a3d` → `#06121d`; low-O₂ boundary as a faint `#64748b` haze band; tuna `#1e293b` + silver belly; sperm whale `#334155` Tier C hazed
- Composition: Ch1 mid-shot (hero centre-left, two neighbours glowing right) · Ch2 diagonal wide (column rising bottom-left → top-right) · Ch3 close (hero right, lanternfish left, tentacles bridging, replay pill top-centre) · Ch4 vertical split (tuna turning above the boundary, whale silhouette below, hero sinking centre).

## 6. Open Questions
All decided by agent default under the user's delegation (see Decision Log); listed for the user's review.
- [x] **Q1 — Place.** *Default: Gulf of California off Santa Rosalía.* Alternative: Monterey Bay (where the deep-glow video was shot, and the squid's recent range expansion).
- [x] **Q2 — Overlap with the cuttlefish tentacle replay and sailfish pack.** *Default: night open-water strike on one glowing lanternfish with a beak hand-off; no teamwork claim.* **User to confirm this is distinct enough.**
- [x] **Q3 — Oxygen gauge.** *Default: qualitative trend bar, no number.*
- [x] **Q4 — "Red devil" myth.** *Default: Ch4 closing fact card.*
- [x] **Q5 — Strike duration on screen.** *Default: stylized, no number.*
- [x] **Q6 — Should the hero escape a sperm whale?** *User, 2026-12-04: yes — Ch4 reworked as "Dawn Dive — The Escape" (see Decision Log).*

---

# Part B — Storyboard Preview (Stage 1b)

## 7. Preview Notes
- [`preview.html`](./preview.html) — started from `plans/episodes/preview-base.html` (frame, HUD rects, `layoutXrayOrganPills` port and X-Ray grammar unchanged); keys `1–4` chapters, `D` depth zone, `X` X-Ray, `Z` exclusion-zone overlay, `M` mobile frame.
- **Zones / light:** Ch1 `twilight` (~300 m, marine snow, no sun); Ch2 `sunlit` geometry tinted **dusk** (weak low-sun shafts); Ch3 `sunlit` geometry tinted **night** (stars above the waterline only, no shafts, moonlit meniscus); Ch4 `sunlit` tinted **dawn**, darkening downward into a low-oxygen haze gradient.
- **Shows:** Tier A squid hero (form shading lit back / shadowed belly, highlight, wrapping chromatophore speckle, near/far fins and arms, eye specular, mantle pulse, waving arms); Tier B lanternfish group (back/front layers) and neighbour squid (backlit glow Ch1, red↔white flashing Ch3); Tier C hazed squid shoal, tuna, sperm whale. Ch3 loops **Beat A real speed → B rewind (cyan wash) → C slow-mo → D back to live** with HUD-safe badge (`y ≥ 136`). X-Ray: glass mantle + cyan rim, gladius/cranium/beak, giant nerves, brain, gills, 3 hearts, vessel, stomach, photophores; 4 pills. Tier 4 "Squid Card": O₂ trend (no %), depth band, catch count.
- **Intentionally not shown:** real kinematics and timing, jet physics, ink, sound, fact cards, spotlights, narration.
- **Feedback & changes:** 2026-12-04 user: rework Ch4 as an escape from a sperm whale — preview Ch4 now loops a 16 s escape (water-push ripples, ink, jet + turn, jaw closes on ink, `Missed!`), whale upgraded to Tier B, action lifted on phones so the Story card doesn't hide it. Earlier browser self-check 2026-12-04: moved Ch3 neighbours clear of the Tier 4 card and the phone Story card; Ch4 hard "edge" line replaced by a gradient (adversarial).

---

# Part C — Production Spec (Stage 1c, the Stage 2 contract)

**Registry identifiers (verified 2026-12-04 by targeted lookup):** `RareEpisodeId` gains `'humboldt_squid_double_life'` (`ts/types.ts` L215 union); `VALID_EPISODE_KINDS` in `ts/chatContext.ts` (L130); `EPISODE_CATALOG` entry in `ts/episodes.ts` (shape as `sailfish_invisible_sword`, L685: `title`, `shortTitle`, `emoji`, `depthLabel`, `durationLabel`, `accentColor`, `recommendedDiver`, `location`); `EPISODE_STORY_CLOCKS` (`ts/episodes.ts` L5193); `EPISODE_INSPECT_HEROES` (`ts/data.ts` L1499); `EPISODE_SOUNDSCAPE` + `SOUND_CUES` (`ts/soundscape.ts` L310 / L149); `layoutXrayOrganPills(pills, W, H, opts)` with `HudLayout` (`ts/render/hudLayout.ts` L17 / L132); routing flag in `ts/routing.ts` (L74 pattern).

- **Catalog entry:** `title: 'Humboldt Squid — The Red Devil's Double Life'`, `shortTitle: 'Humboldt Squid'`, `emoji: '🦑'`, `depthLabel: '0–~400 m'`, `durationLabel: '~133 s'`, `accentColor: '#f87171'`, `recommendedDiver: 'whale'` (the sperm whale hunts them — C16).
- **Atlas pin (`GeoLocation`):** `name: 'Off Santa Rosalía'`, `region: 'Gulf of California, Mexico'`, `lat: 27.3`, `lon: -112.2`, `targetZoom: 3.2`, `whyHere: 'By day these squid hide in a deep low-oxygen layer here; by night they rise to hunt lanternfish near the surface.'` **Cluster impact:** `classifyAtlasCluster(27.3, -112.2)` → `null` (outside `california_current` lat 30–40 and `gulf_florida` lon −98…−76) → **standalone pin**. Nearest pins: Blue Whale, Santa Barbara Channel (34.1°N, 119.8°W, ~10° away); Brine Pool (27.7°N, 91.3°W, ~21° away) — no spiderfy needed. Add the pin to the Atlas parity test.
- **Feature ids (`EpisodeFeatureId`):** `humboldt_squid` (hero), `humboldt_beak` (hero part), `humboldt_lanternfish`, `humboldt_sperm_whale`. `EPISODE_INSPECT_HEROES.humboldt_squid_double_life = ['humboldt_squid', 'humboldt_beak']`.
- **Narration ids:** `humboldt_squid_double_life_ch0…ch3` (`ts/content.ts`, `audio/narration/humboldt_squid_double_life_ch{0–3}.wav`).

## 8. X-Ray Plan
- **"Skeleton" (invertebrate — follows the Ep 15 cuttlefish precedent):** no bones; the structural layer is the **gladius (pen)** along the dorsal mantle (bends with the mantle pulse), the **cartilage cranium** ring around the brain, and the **beak** (opens with `beakGape`). Arm and tentacle centrelines drawn as faint rods that follow live arm kinematics and the Ch3 `tentacleExt`.
- **Organs (Layer 4) with canonical colors:**
  - **Systemic heart** `#ff3b5c` with glow (iconic), wired to the **vessel** toward head and mantle.
  - **Two gill (branchial) hearts** `#fb7185`, one at each gill base.
  - **Gills** `#fb7185` feather pair.
  - **Vessels:** the spec's "chilled violet-blue" variant `rgba(129,140,248,0.85)`, **saturation tied to oxygen:** pale/near-colourless at low O₂ (Ch1, Ch4 deep), vivid violet-blue when oxygenated (Ch2–3) — truthful to hemocyanin (C17) and consistent with the crimson → blue semantics (blue = saving O₂).
  - **Brain** `#f472b6` (ring around the esophagus).
  - **Stomach** `#4ade80` (fills after the Ch3 catch).
  - **Species-unique:** **giant nerve fibres** `#facc15` (stellate ganglion → mantle; flash bright on each jet pulse), **photophores** `#fda4af` dots through the mantle muscle (pulse softly in Ch1).
- **Organ pills (4, ≤ 32 chars):**
  1. `3 hearts • copper blood` → systemic heart (C17)
  2. `Beak • hard tip, soft base` → beak (C13)
  3. `Giant nerve • jet trigger` → stellate ganglion (C18)
  4. `Light organs • glowing skin` → photophore cluster (C6, hedged — "glowing", not "signals")
- **Thermal wash:** none (no thermal story). Optional **O₂ wash** inside the glass: `rgba(129,140,248, 0.10–0.22)` tracking the O₂ trend, α ≤ 0.28, behind anatomy.

## 9. Callouts & Telemetry Plan
| Tier | Text (≤ 32 chars) | Chapter(s) | Anchor / placement | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 — Organ pill | the 4 pills in §8 | all (X-Ray) | `layoutXrayOrganPills` with live `HudLayout` + Squid Card rect in `exclusions` | upright, ≥ 22 px anti-overlap |
| 2 — Environmental | `LESS OXYGEN ↓` | Ch1, Ch4 | left edge, at the top of the low-O₂ gradient; clears live HUD | gradient, never a hard line (C15) |
| 2 — Environmental | `Lanternfish rising` | Ch2 | beside the lanternfish column | C8 wording ("rising", not "together") |
| 3 — Story-beat badge | `Red-white flash!` | Ch3 | top-centre band, `y ≥ 136`, < 4 s | C5 |
| 3 — Story-beat badge | `REAL SPEED` / `↺ REWIND` / `↺ SLOW-MO REPLAY` | Ch3 | top-centre, `y ≥ 136` | replay grammar |
| 3 — Story-beat badge | `Water push!` → `Ink + jet!` → `Missed!` | Ch4 | top-centre band, `y ≥ 136`, each < 4 s | C20, C23, C25 (hedged by narration) |
| 4 — Telemetry card ("Squid Card") | `OXYGEN (trend)` bar High / Rising / Low / Very low · `DEPTH` band (`~300 m`, `300 → 40 m`, `~20 m`, `40 → 300 m`) · `LANTERNFISH 0/1` | all | Right edge, width `128 px` desktop / `96 px` phone; pure `humboldtCardRect(w, h)` passed as `exclusions` (no `rightMargin` strip) | no % or mg/L (C4); depth bands only (C3) |

- **Fact cards (clickable targets, approved wording only):**
  - **Humboldt squid** — C1 + C2 + C3 ("Big adults can grow over a metre long… Most live only about a year… By day it mostly stays deeper than 250 metres…") + "Ask Gemini…".
  - **Lanternfish** — C8 ("In the Gulf of California, its main food is small glowing lanternfish.") + lanternfish rise at night (C8).
  - **Sperm whale** — C16 + "It breathes air, so low oxygen in the water doesn't stop it." + C21 ("Most of the whale's clicking is too high-pitched for squid, so they probably can't hear it coming.")
  - **Beak** (hero part) — C13 + C12 (suckerin rings).
- **Closing fact card (Ch4, after narration):** C14 approved myth-bust wording.

## 10. On-Paper Narration Timing
`Est. clip = words ÷ 1.3 words/s` (conservative rate measured from shipped clips). Target headroom `≥ 3.0 s` per chapter.

| Ch | Narration text | Words | Est. clip (s) | Planned chapter (s) | Est. headroom (s) | Claims used (C#) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | "Daytime, three hundred metres down off Mexico. There's very little oxygen here, so few big fish stay. A Humboldt squid waits, its energy turned way down. Scientists think tiny light organs make its skin patterns glow." | 36 | 27.7 | 32 | **4.3** | C3, C15, C4, C6 |
| 2 | "Sunset. The squid rises like a jet, squeezing water out of a tube while its fins steer. Lanternfish, its main food here, rise at the same time." | 27 | 20.8 | 26 | **5.2** | C3, C10, C8 |
| 3 | "Night, near the surface. Beside other squid, it flashes red-white-red. Then — snap! Two tentacles shoot out. Blink and you missed it, so let's rewind. Toothed suckers grip, and the arms pass the fish to a super-hard beak." | 38 | 29.2 | 36 | **6.8** | C5, C11, C12, C13 |
| 4 | "Dawn. The squid sinks back into the low-oxygen dark. But a sperm whale breathes air, so it can follow. A last-second push of water warns the squid. Ink probably can't fool sonar. One huge jet, a sharp turn. Missed! Scientists think some squid escape like this." | 46 | 35.4 | 39 | **3.6** | C3, C16, C20, C23, C25 |

- **Wording checks:** Ch1 "few big fish stay" = C15 hedge; "energy turned way down" is C4's qualitative finding (numbers stay on the fact card with "in lab tests"); "Scientists think" carries C6. Ch3 states the flash, not its meaning (C5 function only on the fact card). Ch4: "can follow" = C16 (air-breather; first principles); "last-second push of water" = C20 hedge (near-field only); "probably can't fool sonar" = C23; "Scientists think some squid escape like this" carries C25 and makes clear the escape is not filmed. C15 (tuna) is now visual only.
- **`EPISODE_STORY_CLOCKS` plan:** `humboldt_squid_double_life: { elapsedKnots: [0, 32, 58, 94, 133], storyKnots: [0, 24, 48, 72, 96] }` → 133 s real. Ch3 (36 s) holds the full replay plus 6.8 s headroom; Ch4 (39 s) holds the escape plus 3.6 s headroom.
- **Ch4 escape timeline (story clock s within the chapter):** sink + tuna lingers 0–7 · whale closes in (regular clicks, plankton sparkle) 7–12 · water-push ripples reach the squid 12–13.5 (`Water push!`) · ink puff 13.5 · jet + sharp turn 14–15 (`Ink + jet!`, motion streak, giant nerves flash in X-Ray) · jaw closes on ink 15.5–17 (`Missed!`) · squid dims and fades 17–24. Real speed only; no second replay (the tentacle strike keeps the episode's one replay).
- **High-speed replay plan:** action = **tentacle shot** at one lanternfish (real duration stylized as a ~0.12 s snap, no number on screen; C11). Pure evaluator `evaluateTentacleStrike(strikeU)` → `{ tentacleExt, clubGrip, preyX, preyCaught, beakGape }`, `strikeU ∈ [0,1]`. Ch3 storyboard beats (story clock s within the chapter): approach + flash 0–6 · **Beat A** 6–10 (real-speed snap at 7.0, motion-blur streak, `humboldt_real_snap`, ≥ 2.0 s aftermath hold) · **Beat B** 10–11.5 (`u: 1 → 0`, cyan `rewindFlash`, `↺ REWIND`, shared `replay_rewind`) · **Beat C** 11.5–20 (`↺ SLOW-MO REPLAY`, vignette, suckers + beak hand-off, `humboldt_slowmo_grip`) · **Beat D** 20–24 ($C^0$ settle, swallow `fish_swallow`). Narration's "Blink and you missed it, so let's rewind" lands in Beat B.

- **Science claim added in 1c:** **C19** — sperm whales make regular echolocation clicks while searching for prey at depth (Watwood et al. 2006, *J Anim Ecol* 75:814) · Ch4 sound only · H · Spot-checked in 1c (not in the 1a adversarial pass) · Use · no narration; clicks only (no "creak" unless a hunt is shown).

## 11. Standards Compliance
For each standard: how the design meets it (in 1c), then ticked in Stage 2 once verified.

### 11.1 Radiographic X-Ray — [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md)
How the design meets it: mantle/head/arms fade with `1 - 0.74 * xa` into a glass hull with the cyan rim; structural layer = gladius + cartilage cranium + beak + arm/tentacle rods moving with live kinematics (invertebrate, Ep 15 precedent); systemic heart `#ff3b5c` wired to the violet-blue vessel, gill hearts + gills, brain, stomach, giant nerves and photophores fill the mantle (well under 50 % blank); 4 pills via the shared layout; Inspect Zoom heroes `humboldt_squid`, `humboldt_beak` drawn inside `beginHeroInspect()` / `endHeroInspect()`.
- [x] Glass shell + cyan rim: skin fades (`1 - 0.74 * xa`) into translucent glass with `rgba(138, 232, 255, 0.78)` rim — no opaque FLIR skin.
- [x] Articulated skeleton: skull/jaw, segmented spine, ribs, fin/limb bones present and moving with live kinematics.
- [x] Connected organs: iconic `#ff3b5c` heart + glow wired into a vessel/aorta; lungs or gills present; species-unique organs highlighted.
- [x] Consistent color semantics: crimson → icy blue for cold/vasoconstriction; thermal washes low-alpha (`≤ 0.28`) behind organs.
- [x] Biological completeness: no more than 50% of the body left blank in X-Ray.
- [x] Museum-diagram organ pills: `10.5px Nunito` dark-navy pills, colored `1px` border, dotted leaders, pinpoint dots, safe HUD margins, vertical anti-overlap.
- [x] Natural view unaffected: X-Ray off restores the exact natural creature; nothing drawn at `xrayAlpha <= 0.02`.
- [x] 2× Inspect Zoom: paused + X-Ray + hover (or the hero's fact card) eases the hero to `2×` around the inspected point; hero features registered in `EPISODE_INSPECT_HEROES` and drawn inside `beginHeroInspect()` / `endHeroInspect()`.

### 11.2 On-Canvas Callouts — [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md)
How the design meets it: the §9 table assigns every message to a tier; pills go through `drawXrayOrganPills()` / `layoutXrayOrganPills()` with the live `HudLayout`; the Squid Card exports `humboldtCardRect(w, h)`, passed as `exclusions`; replay badges top-centre at `y ≥ 136`; Nunito pills / Outfit text; check all 4 chapters at `1280×800`, `768×1024`, `390×844` (the preview showed the Ch3 neighbours need phone-specific placement).
- [x] Every on-canvas message belongs to one of the 4 tiers (no ad-hoc prose banners).
- [x] Shared helpers used: `renderLabelPills()` / `drawXrayOrganPills()`.
- [x] Zero ad-hoc X-Ray banners or unboxed floating vitals; no Story Dock duplication; pills `≤ 32` chars.
- [x] Bundled fonts only (`Nunito` / `Outfit`).
- [x] Live-HUD clearance via the shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`): pill box in `[topInset + 8, H − bottomInset − 8]`, pushed ≥ 8 px out of side cards / FAB / Tier 4 rects, `≥ 22 px` anti-overlap, never drawn under HUD; Tier 2–3 also clear the live HUD; pills always upright.
- [x] Tier 4 rect helper: every side card exports a `…Rect(w, h)` helper passed as `exclusions` (no full-height `rightMargin`).
- [x] Safe margins verified at `1280×800`, `768×1024` and `390×844`, in every chapter.
- [x] Pill-layout invariants green in `tests/simulation.test.ts`.

### 11.3 Pacing & Continuity — [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md)
How the design meets it (link §10): headroom 4.3 / 5.2 / 6.8 / 3.6 s on paper; story clock `[0,32,58,94,133]` ↔ `[0,24,48,72,96]`; mantle pulse, arm wave, marine snow, lanternfish twinkle and flashing run on `state.time`; the hero pose (x, y, pitch) is one continuous path through the dusk rise and dawn sink with seam-matched keyframes (Ch1 end pitch 0 → Ch2 start pitch 0, easing to −0.62; Ch3 end at the surface → Ch4 starts at the same point, pitch easing to +1.05).
- [x] Headroom: every chapter `≥ 3.0 s` over its WAV (`tests/narration.test.ts`).
- [x] Story clock: `EPISODE_STORY_CLOCKS` matches `chapterBoundariesSec`, strictly increasing, round-trips.
- [x] Fluid with and without voice: completes with `narratorBusy` false/true with zero stalls at `1×`.
- [x] Living motion driven by `state.time`, never solely by `ep.elapsed` (no frozen ocean on boundary holds).
- [x] $C^0$ continuity: zero position/depth/pitch/morph jumps at every chapter seam (`tests/simulation.test.ts`).

### 11.4 High-Speed Replay — [`high-speed-replay-spec.md`](../../../../rules/standards/high-speed-replay-spec.md)
Applies? **Yes** — the tentacle shot is ballistic and well under 0.5 s (C11). Evaluator `evaluateTentacleStrike(strikeU)`; beats per §10. The Ch4 escape jet is shown at real speed only: it is a whole-body jet over about a second, not a sub-half-second ballistic act, so the standard does not require a replay, and a second replay would dilute Ch3.
- [x] Single pure evaluator: Beats A and C share one `evaluate<Action>(strikeU)`, `strikeU ∈ [0, 1]`.
- [x] Beat A: `1.0×` real speed with motion-blur streak, crisp SFX, `≥ 2.0 s` aftermath hold.
- [x] Beat B: smooth `u: 1 → 0` rewind scrub with cyan `rewindFlash` and rewind pill.
- [x] Beat C: top-center `↺ SLOW-MO REPLAY` pill (HUD-safe; hit badges at `y ≥ 136`), vignette, separated SFX/telemetry.
- [x] Beat D: clean $C^0$ settle back to live; narration calls out the rewind beat; `≥ 3.0 s` headroom.

### 11.5 Platform & UX — [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md)
How the design meets it (actual content): 4-step stepper "Basement · Rise · Flash & Strike · Dawn Dive"; Atlas pin per the Part C header (standalone); summary modal `sumPrey: "1 lanternfish"`, depth range `0–~400 m`, `sumSpotted: "Gulf of California, Mexico"`; Gemini scene chips: "Why does it hide where there's so little oxygen?", "How do squid talk with light?", "Who hunts the Humboldt squid?"; 3 chips per target (e.g. beak: "How can a beak be hard and soft?", "What is suckerin?", "Could engineers copy it?"); 12 spotlights — Ch1 hero mantle · neighbour glow · O₂ gradient; Ch2 jet funnel · lanternfish column · rising depth meter; Ch3 flashing neighbour · tentacle clubs · beak; Ch4 water push · ink cloud · whale's jaw; 4 clickable targets (§9 fact cards).
- [x] Progress rail with 3 chapter ticks; 4-step phase stepper with click and `1`–`4` chapter jumping.
- [x] Completes once (`experience_complete` on the edge only); triple chime after `2.0 s` quiet; summary modal shown.
- [x] Atlas pin: `GeoLocation` (`name`, `region`, `lat`, `lon`, `targetZoom`, `whyHere`) registered in `EPISODE_CATALOG` and `ts/atlasMap.ts`, with test parity.
- [x] Story Dock beats + Story Archive → Gemini Dive Story Log.
- [x] Gemini: registered in `VALID_EPISODE_KINDS`, episode-aware system instruction, 3 starter chips for scene and each clickable target.
- [x] Controls parity: `Space`, `R`, `X`, `1`–`4`, `1× / 1.5× / 2×`, `E`, live Mission HUD telemetry.
- [x] Summary modal: `sumPrey`, depth range, `sumSpotted`.
- [x] 12 spotlights (3 per chapter) with finite, visible world positions.
- [x] 3–4 clickable targets with fact cards, mini-portraits, and "Ask Gemini…".

### 11.6 Dimensional Rendering — [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md)
How the design meets it (tier map): **A** — hero Humboldt squid (lit-back / shadowed-belly mantle, highlight, wrapping chromatophore speckle, near/far fins and arms, eye specular, translucent fin edges); **B** — neighbour squid (shaded, back/front layered), lanternfish group (two layers, belly photophores), tuna (shaded, Ch4), **sperm whale (Ch4, shaded, eye; part of the action)**; **C** — distant squid shoal, marine snow (hazed toward the water colour). Scene: twilight gradient (Ch1); dusk/dawn sunlit geometry with weak low-sun shafts and the waterline band (Ch2, Ch4); night surface with no shafts, stars only above the waterline and a moonlit meniscus (Ch3); one light source per chapter, from above; the lanternfish crowd (> 20) uses a cached sprite.
- [x] Tier map: each actor listed with its tier (A Hero / B Supporting / C Background).
- [x] Tier A hero: form shading (real countershading where present), highlight/rim light, body-wrapping markings, near/far appendages, eye specular, transmitted light on translucent parts.
- [x] Tier B supporting actors: body shading plus back/front layering for groups; individuals visible against the water.
- [x] Tier C background: depth haze (smaller, lower contrast, fading toward the water color).
- [x] Scene depth: water depth gradient, light shafts in sunlit scenes, waterline reflection band where the surface shows; dark scenes use ambient/bioluminescent light, not fake sun.
- [x] Readability: every silhouette clear against the water at `1280×800` and `390×844`.
- [x] One consistent light source for all highlights and shafts.
- [x] X-Ray compatible: shading fades with the skin (`1 - 0.74 * xa`); X-Ray off restores the exact natural view.
- [x] Performance: crowds (`> ~20`) use cached sprites or shared gradients.
- [x] Vivid & accurate feeding / signature-action animation: prey capture and consumption (or signature foraging act) is animated with clear, biomechanically accurate articulation (no generic lunge or instant vanish) in both natural view and X-Ray.

### 11.7 Episode Soundscape — [`episode-soundscape-spec.md`](../../../../rules/standards/episode-soundscape-spec.md)
How the design meets it: `EPISODE_SOUNDSCAPE.humboldt_squid_double_life = { habitat: ['twilight', 'open_pelagic', 'surface_waves', 'twilight'], openingCue: 'deep_rumble', incidental: [biolum_pulse ×3 (Ch1–2), humboldt_jet_pulse ×3 (all), school_swish ×2 (Ch2–3), humboldt_whale_click ×2 (Ch4 only)]; Ch4 event cues `humboldt_ink_puff`, `humboldt_escape_jet`, `humboldt_whale_jaw_miss` (one-shot, not incidental), incidentalMode: replayMode(ch3Beat, ['real_speed', 'rewind'], 'slow_mo') }`. New owned cues with their own synths: `humboldt_jet_pulse`, `humboldt_real_snap`, `humboldt_slowmo_grip`, `humboldt_whale_click`, `humboldt_ink_puff`, `humboldt_escape_jet`, `humboldt_whale_jaw_miss`. Squid have no known calls → movement/water sounds only; the whale clicks are backed by C19. Twilight chapters keep gaps ≤ 8 s, surface ≤ 6 s; no hush windows needed.
- [x] `EPISODE_SOUNDSCAPE` entry with per-chapter habitat, opening cue and incidental pool
- [x] Gap test green (`≤ 6.0 s` sunlit / `≤ 8.0 s` twilight & abyssal; hush windows `≤ 12 s` each, `≤ 20 %` total)
- [x] Cues keep running through boundary holds; quiet from `COMPLETE` to chime + 3 s, then half density
- [x] Ownership test green (every cue owned or shared; one synth per cue; no borrowed species sounds)
- [x] Animal-call sounds backed by Science Claims Table rows; movement or water sounds for species with no known calls
- [x] Mix budget respected (incidental peak `≤ 0.06`, bed `≤ 0.07`, 4-voice cap); replay Beat A + B free of incidental cues, Beat C soft

### 11.x New standards
None: all 7 files in `rules/standards/` (checked 2026-12-04) are mirrored above.

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)

## 12. Verification Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | **PASS (286/286)** | 2026-12-04 | All 44 suites green (narration WAV headroom 9.8–13.7 s, soundscape, hero-inspect-zoom, simulation, standards-sync) |
| Live browser check (deep links, `Esc`, Back/Forward, zero console errors) | **PASS** (user-verified) | 2026-12-04 | Verified on `http://localhost:8123/?episode=humboldt_squid_double_life`; Ch2 vertical climb & scenery progression confirmed |
| `/audit-me plans/episodes/<slug> <base-branch> <url>` | **PASS** | 2026-12-04 | Audited commit `3874880` vs `20261204`; 2 Must-Fix + 1 Nice-to-Have resolved |
| `/grill-this <base-branch>` | **PASS** (commit `3874880` → clean) | 2026-12-04 | Verdict: **PASS** (Must-Fix: added `layoutXrayOrganPills` + `humboldtCardRect` test at 3 viewports + review row; Nice-to-Have: added Ch4 `17–24 s` hero fade; Deferred: none) |
| Shipped narration/callouts/telemetry match §4 claims table | **PASS** | 2026-12-04 | Exact §10 approved wording, qualitative O₂ bar, no ms/speed/% numbers |
| All §11 checkboxes ticked (or `N/A` with reason) | **PASS** | 2026-12-04 | All 7 standards ticked |

## 13. Post-Implementation Findings
| Finding | Source (audit / grill / user) | Resolution | Status |
| :--- | :--- | :--- | :--- |
