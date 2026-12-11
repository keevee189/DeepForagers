# Episode 20: Sailfish (*Istiophorus platypterus*) — "The Invisible Sword"

> **How to use this template:** Copy to `plans/episodes/<slug>/DESIGN.md` at the start of Stage 1a. This file is the **single source of truth** for the feature: Stage 2 implements exactly what it specifies, verification checks against it, and archival requires it to be complete. Fill each Part only during its own sub-step (see `AGENTS.md`); leave later Parts as `_Pending (1b)_` / `_Pending (1c)_`.
>
> **Links:** Standard links below resolve from `plans/episodes/<slug>/DESIGN.md` (where copies live), not from this template file.
>
> **Standards mirror rule:** Part C §11 repeats the checklists of every file in `rules/standards/`. The standard files are authoritative: if a standard is added or changed, update this template in the same change. If a mirror line and its standard disagree, the standard wins.

## Status & Sign-Off Log

| Gate | Status | Signed off by / date | User's words | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1a — Concept & Science | **Approved** | User, 2026-12-03 | "Concept approved" | Q1–Q6 resolved; strip saved as `storyboard.svg` |
| 1b — Storyboard Preview | **Approved** | User, 2026-12-03 | "Storyboard approved" | `preview-base.html` approved ("Base approved"); `preview.html` with top-view slash inset, LEFTY/RIGHTY pop-ups, phone framing |
| 1c — Production Spec | **Approved** | User, 2026-12-03 | "Spec approved" | Implementation go-ahead confirmed ("implement episode 20 - the sailfish saga") |
| Stage 2 — Implemented | **Implemented** | Agent, 2026-12-03 | "implement episode 20 - the sailfish saga" | Implemented across `ts/`, `tests/`, `audio/narration/`; awaiting post-implementation review & archival |
| Archival | **Archived** | User, 2026-12-03 | "Verified, archive it" | Both reviews re-run on a clean tree with no open Must-Fix; deferred polish in `nice-to-have-fixes.md`; folder moved to `plans/episodes/shipped/` |

- **Slug:** `episode-20-sailfish` (renamed from `indo-pacific-sailfish` per Q1, then to the `episode-<NN>-<name>` scheme on 2026-12-03) · **Branch:** `20261203-episode-20-sailfish` (cut from `20261203`)
- **Files in this folder:** `DESIGN.md` · `storyboard.svg` (after 1a) · `preview.html` (after 1b) · `nice-to-have-fixes.md` (deferred post-review polish, 2026-12-03)

## Decision Log
Read this first when resuming. One line per decision. A logged decision is reopened only if the user reopens it, or if new evidence (e.g., an adversarial verdict) contradicts it — then flag it to the user; never change it silently.

| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-03 | 1a (proposed) | Make **stealth + teamwork**, not top speed, the episode's core; bust the "110 km/h" myth on screen | Keep the "110 km/h Fencing Match" framing | The 110 km/h figure is unsupported (C13). The well-measured science (invisible bill, 13 g slash, turn-taking) is a better and true story |
| 2026-12-03 | 1a (adversarial) | 0.28 s is the bill's quiet time *inside* the school before the slash, not the slash itself: moved to Ch2 as a stealth fact; Ch3 slash duration stylized | Show "0.28 s slash" on screen | Adversarial verdict on C6: refuted as worded |
| 2026-12-03 | 1a (user feedback) | Use the **house sunlight-zone water and sky** (incl. the waterline light-reflection gradient) with near-black sailfish and dark-backed white sardines (v6) | v1 saturated blue + cobalt fish (blue overload); v2 teal (too intense); v3 very light aqua (sardines hard to spot); v4 soft teal (off-house style) | User pointed to the app's established water/air look for consistency. Contrast comes from brightness: real sailfish are blue-backed (countershading). **Confirmed by user 2026-12-03:** "This looks so much better… the gradient and light rays in water… gives an illusion of a 3D while the earlier ones just looked plain 2D" |
| 2026-12-03 | 1a (user feedback) | Draw actors in 3D: shaded bodies, sun highlight, flank bars that wrap the body, near/far fins, backlit sail, distance haze (v7) | Flat 2D silhouettes (v1–v6) | User: flat fish read as plain 2D; 3D cues match the water's depth illusion |
| 2026-12-03 | 1a (Q2, user) | Keep the sardine ball with differentiators (a)–(d) **and** add the signature beat **"Lefties and Righties"** (Ch 4: L/R side markers per hunter; X-Ray bill teeth worn on one side) | Rely on (a)–(d) alone; de-emphasize the ball; wall of sails (C3 function only a hypothesis); stripe-flash relay (C4 weak) | Strongest science of the candidates (C12, Kurvers 2017); unique among shipped episodes; kid-relatable |
| 2026-12-03 | 1a (Q3, user) | Color flash: hero visibly darkens with orange spots in Ch 2, plus **one** hedged narration line (C4 wording) | Visual only; leave it out | Real but under-studied behavior becomes a "nobody knows yet" wonder moment without over-claiming |
| 2026-12-03 | 1a (Q4, user) | Myth-bust ("110 km/h? Myth") as the Ch 4 closing card, after the real superpowers are shown | Open Ch 1 with it; bookend Ch 1 + Ch 4 | The truth lands as a payoff; the opening stays on what the sailfish *can* do |
| 2026-12-03 | 1a (Q5, user) | Ch 3 is one clean slash (real speed → rewind → slow-mo); the tap appears only on the bill fact card (C8) | Tap cutaway in Ch 3; tap as a finishing move in Ch 4 | Keeps the replay focused per the high-speed replay standard and the narration short |
| 2026-12-03 | 1a (Q6, user) | Say "sardines" in narration and callouts; the fact card gives "Round sardinella (*Sardinella aurita*), ~19 cm" | "Sardinella" throughout | Familiar for kids, still precise where it counts |
| 2026-12-03 | 1b (user) | Ch 3 golden shot gets a **top-view inset** of the sideways slash; main view keeps the accurate foreshortened bill | Fanned arc in side view (implies a vertical swing); side view only (slash not obvious) | User: the slash is the golden shot and must be obvious |
| 2026-12-03 | 1b (user) | L/R = Tier 3 pop-up badge (`LEFTY`/`RIGHTY`) on the active attacker only, < 4 s | Persistent L/R labels on every hunter (fits no callout tier) | Callouts standard; user approved |
| 2026-12-03 | 1b (user) | Phone framing: action placed higher/left; Tier 4 card 96 px on phones | Same framing as desktop (action hidden by Story card and Tier 4 card) | User took the recommendation |
| 2026-12-03 | 1c (post-fix update) | Adopt the merged live-HUD clearance model: Hunt Card and Ch 3 top-view inset become rect `exclusions`; previews refreshed | Old fixed 92 / h−134 band + `rightMargin` 156/124 strip | Fix `plans/fixes/shipped/pill-clamp-hud-clearance` merged into `20261203`; the user asked to build on top of it. Wording/mechanism only; no design change |
| 2026-12-03 | Process (user) | Rename folder to `episode-20-sailfish` (Episode 20, next free number after Ep 19) | `sailfish` | Match the `episode-<NN>-<name>` folder scheme |
| 2026-12-03 | Process (user) | New binding standard `rules/standards/dimensional-rendering-spec.md` (3D treatment tiers A/B/C); mirrored as §11.6 here and in the template | 3D only as a per-episode style choice | User: "Wherever possible our heroes or even other participants should receive a 3D treatment than 2D. 2D only where an object may not be that important and is far from action." Approved: "Yes, write it" |
| 2026-12-03 | 1a (Q1, user) | Name the episode **"Sailfish"** and pin it ~30–70 km off Isla Mujeres / Cancún (Mexican Caribbean); slug renamed to `sailfish` | "Indo-Pacific Sailfish" at Baja (behaviors borrowed from Atlantic studies); "Atlantic Sailfish" (takes a side in the species debate) | Matches where the behavior was filmed; avoids the one-vs-two-species debate (C15). Atlas: nearest pins are Swordfish (25.4°N, 79.6°W) and Brine Pool (27.7°N, 91.3°W), each ~6–7° away; cluster check in 1c |
| 2026-12-03 | Stage 2 review (grill/audit) | Ch 4 turn order is pack #1 → #2 → #3 → **hero (4th attacker)**; the hero's attack lands the single catch at 118.5 s (counter, stomach fill and SFX together). Pack #4–#5 hold back, hazed. All 6 hunters on screen | Catch credited to an undrawn pack member at 116.5 s plus an extra, uncounted hero attack | Live audit: the catch happened with no attacker on screen and the counter contradicted the 5 attacks shown (C10) |
| 2026-12-03 | Stage 2 review (audit) | Top-View Inset placement is **adaptive**: beside the action (left of the Hunt Card, top y = 258, shrunk to fit, min 150 px wide), else below the action and Hunt Card; phones unchanged. Never covers the sardine ball or hero | Fixed 340×210 at y ≈ 258 left of the Hunt Card | Live audit at 1280×800: the fixed inset hid the sardine ball and contact point during the slow-mo golden shot |
| 2026-12-03 | Stage 2 review (grill re-run) | On **short desktop windows** with no room beside or below the action (e.g. 960×540, 1024×600, 800×600), the Top-View Inset takes the **Hunt Card's column** during Ch 3 Beats B–D and the Hunt Card fades out while the inset shows (`sailfishTopViewLayout().replacesHuntCard`, `sailfishHuntCardAlpha()`). Standard desktop (≥ 1024×720) and phones keep both | Shrink the inset below ~110 px; let the inset sit on top of the Hunt Card; cover the sardine ball | The screen is full on short windows; the card's C7 numbers stay visible in the Mission HUD phase label and Story Dock during the replay |
| 2026-12-03 | Stage 2 review (grill/audit) | Show water temperature as **~26 °C** (new row C17) | Unsourced `25.5°C` | Every on-screen number needs a claim row; February climatology off Isla Mujeres averages ~26 °C. **Accepted by user 2026-12-03 ("Accept C17, go")** |
| 2026-12-03 | Stage 2 review (grill/audit) | Cut "a mixed pack keeps sardines from predicting…" and the "1 in 4, *so* they take turns" causal wording; use approved C11 wording instead | Keep as stated fact | Not in the claims table (C11/C12 do not support it as fact) |

---

# Part A — Concept & Science (Stage 1a)

## 1. Hook & Logline
- **Scientific hook:** The sailfish is famous for a speed it never had (110 km/h). Its real superpower is sneakier. Its needle-thin bill slides into a sardine school **without a single sardine noticing**, then can wait there for about a quarter of a second before whipping sideways in a blink, its tip accelerating at **~13 g**, one of the highest accelerations ever measured in an aquatic vertebrate. And it hunts with a team that **takes turns**, so every slash wounds sardines for the next hunter.
- **Logline:** *"The sailfish isn't the fastest fish in the sea — it's the sneakiest sword fighter, and it never fights alone."*
- **Location & depth band:** 30–70 km offshore of Cancún / Isla Mujeres, off Mexico's Yucatán Peninsula (Caribbean side), February · `0–5 m` (bait ball herded to the surface; water ~30–40 m deep) · estimated runtime `~104–110 s` (set by the narration in 1c).

## 2. Four-Chapter Outline
| Ch | Title | What happens on screen | What the viewer learns | Signature visual |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Raise the Sails** | Turquoise surface water under bright sun, frigatebirds circling above. A pack of 6 sailfish peels a small sardine ball (~60 fish shown) off a huge school and herds it up to the surface. Sails and pelvic fins flare open. | Sailfish hunt in groups; they split off small schools and pin them against the surface (C1, C2, C3). | Six cobalt sails fanning open around a silver ball against the bright surface |
| 2 | **The Invisible Sword** | Close-up. The hero's flank darkens to near-black (C4). Its thin bill slides into the edge of the ball and rests there for about a quarter of a second; the sardines next to it **don't flinch**. A wider, chunkier shape (a ghost outline of a fat-headed predator) would have scattered them (comparison only). | A narrow bill is nearly invisible to prey; the raised sail helps keep the bill steady (C3, C5). | Bill tip deep inside a calm, unbroken sardine school |
| 3 | **Blink — Slash!** | **High-speed replay.** Beat A: real-speed sideways slash (a blink; stylized duration, no number on screen), a spray of silver scales, "what just happened?". Beat B: rewind. Beat C: slow-mo, showing the bill arc, tip speed and acceleration, at least 2 sardines clipped, scales peeling off. (Tap vs slash lives on the bill fact card, not on screen.) | The bill tip is the fast part: ~6 m/s and ~13 g. Slashes **wound** rather than kill (C6–C9). | Slow-mo bill arc with a scale-spray trail and the `↺ SLOW-MO REPLAY` pill |
| 4 | **Lefties & Righties** (take turns) | The pack rotates: one hunter attacks while the others hold back. **Signature beat "Lefties and Righties":** each pack member's attack shows a small `L` / `R` side marker. The pack is a mix, so the sardines can't predict which side the next slash comes from; X-Ray shows the hero's bill teeth worn on its favorite side. Wounded sardines (white/pink marks) lag behind the ball and get picked off. The ball shrinks. Closing myth-bust card: "110 km/h? Myth. Nearer 30 km/h." | Only ~1 in 4 attacks catches a fish, but most slashes wound some. Scientists think taking turns helps the whole group. Each hunter has a favorite side, and a mixed pack is harder to predict (C10–C13). | Rotating sailfish around a shrinking, scarred ball; the myth stamp |

## 3. Differentiation
Closest existing episodes: **Episode 9 — Pelagic Thresher Shark**, **Episode 13 — Swordfish**, **Episode 14 — Cape Gannet & the Sardine Run**.

| Dimension | This feature (Sailfish) | Closest: Ep 9 Thresher | Closest: Ep 13 Swordfish | Closest: Ep 14 Cape Gannet |
| :--- | :--- | :--- | :--- | :--- |
| Core behavior / phenomenon | **Stealth + teamwork**: an undetected bill, wounding slashes, turn-taking pack hunting | Solo tail-whip; **shockwave** stuns fish without contact | Solo **eye heater** gives warm-eye "bullet-time" vision in the cold dark | Air-to-sea **plunge dive**; impact protection |
| Habitat & depth band | Turquoise Caribbean surface, `0–5 m`, a full **pack** of hunters on screen | Sunlit pelagic `18–25 m`, Philippines, one shark | Dawn descent to `500 m`, near-black | Sky `+30 m` → sea `−12 m`, South Africa |
| X-Ray story (star organs/structures) | **The bill as a tool**: rostrum + micro-teeth worn on one side; **sail fin rays** with erector muscles as stabilizers; pelvic fins | Dorsal spine coil, cavitation pocket, shockwave iso-bars | **Thermal**: eye heater, rete, warm brain | Air-sac airbags, beak/skull, diving bradycardia |
| Signature on-screen moment | **Lefties and Righties**: a mixed pack of left- and right-side slashers taking turns (L/R markers, one-side-worn bill teeth in X-Ray); plus the bill **sitting calmly inside** an unbroken school, waiting ~¼ s unnoticed, then a blink-fast slash that clips at least 2 fish | Overhead whip-crack and a cavitation bubble crescent | Cold-eye stutter vs warm-eye bullet-time | Waterline impact and bubble cone |
| High-speed replay use | **Yes**: sideways bill slash (well under 0.5 s); the slow-mo shows **scales peeling** (wounding, not killing) | Yes: tail whip; the slow-mo shows cavitation | Exempt (perception, not a hidden strike) | Yes: plunge impact |

**Verdict:** The science is clearly distinct. Its pillars are an undetected weapon, wounding instead of stunning, and turn-taking teamwork, none of which any shipped episode covers. **But the visual setup overlaps:** this would be the **third sardine-baitball episode** (after Ep 9 and Ep 14) and the **third high-speed replay of a strike on sardines** (after Ep 9). The signature frame, a calm school with a bill inside it, is distinct, but the overall "silver ball + one fast hit + replay" pattern is not. This was flagged as **Q2**; the user resolved it by adding the **Lefties and Righties** signature beat (Ch 4), which no shipped episode has.

## 4. Science Claims Table
Every factual claim that reaches the screen (narration, callouts, fact cards, on-screen numbers).

| # | Claim | Where used | Source (author, year, venue / URL) | Confidence (H/M/L) | Adversarial verdict (Holds / Weakened / Refuted) | Decision (Use / Hedge / Cut) | Approved wording |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| C1 | Groups of ~6–40 sailfish hunt round sardinella (*Sardinella aurita*, ~19 cm "sardines") 30–70 km off Cancún, near the surface, in winter (season ~Jan–Mar; filmed Feb) | Ch1 narration, Atlas pin, summary | Domenici et al. 2014, *Proc R Soc B* 281:20140444 ([PMC4043100](https://pmc.ncbi.nlm.nih.gov/articles/PMC4043100)); Herbert-Read et al. 2016, *Proc R Soc B* 283:20161671 ([PMC5124094](https://pmc.ncbi.nlm.nih.gov/articles/PMC5124094)); dive/angler season reports | H | Holds (minor: 0–5 m is the filming depth; season is not only Feb) | Use | "In winter, off Mexico's Yucatán coast, groups of sailfish hunt sardines right near the surface." |
| C2 | They split small schools (~25–150 fish) off schools of thousands and push them toward the surface | Ch1 narration, Tier 2 callout | Herbert-Read et al. 2016 | H | Holds | Use | "The team cuts a small group of sardines away from the big school." Range only, never a precise count. |
| C3 | Sail and pelvic fins are always raised before and during attacks; scientists *propose* they act as stabilizers that make the bill more accurate, and may help herd | Ch1–2 narration, X-Ray pill on sail | Domenici et al. 2014 ("probably act as control surfaces"); Marras et al. 2015, *Integr Comp Biol* 55:719 ([doi:10.1093/icb/icv017](https://doi.org/10.1093/icb/icv017)) | Raised: H · Function: M | Holds as a hypothesis | Use (raised) / Hedge (function) | "Scientists think the raised sail may help keep the sailfish steady, so its bill hits more accurately." Pill: `Sail • may steady the bill` |
| C4 | Flanks darken to almost black just before an attack; some show stronger vertical stripes and blue/orange spots. Why is unknown | Ch2 natural view + hedged line | Domenici et al. 2014 (unquantified field note). *Not* Burns et al. 2024 (that study is striped marlin) | M | Weakened (one observational note; resting sailfish already have ~20 faint bars) | Hedge | "Divers have seen sailfish flash darker and stripier just before they attack. Nobody knows why yet; it might be a signal to the others." Never present the marlin turn-taking signal as a sailfish fact. |
| C5 | The bill can slip into the school without the sardines reacting (targeted and nearby fish behave the same) | Ch2 narration (core claim) | Domenici et al. 2014 | H | Holds (core); the general "narrow predators" rule is the authors' interpretation | Use (core) / Cut (generalization) | "The thin bill can slip right into the school, and the sardines don't seem to notice it." |
| C6 | ~~The slash lasts ~0.28 s~~. Corrected: the bill can rest **inside the school for ~0.28 s *before* the slash** (bill-contact phase, 0.19–0.42 s, n = 21) without a reaction. The slash itself is far shorter than 0.5 s (turning rate ~575 °/s), but no exact slash duration is published | Ch2 bonus fact (0.28 s); Ch3 replay timing (stylized) | Domenici et al. 2014 (Methods: phase "ends when the actual slashing event starts") | H (corrected meaning) | **Refuted as originally worded**; corrected wording holds | Use (corrected) · Cut "slash lasts 0.28 s" | Ch2: "The bill can wait inside the school for about a quarter of a second, and still nobody panics." Ch3: "The slash is over in a blink." Real-speed slash duration on screen is stylized; no "0.28 s" in the replay. |
| C7 | Bill-tip peak speed averages ~6 m/s and peak acceleration ~130 m/s² (≈13 g), "one of the highest accelerations ever recorded in an aquatic vertebrate". Includes head swing; not body speed | Ch3 slow-mo telemetry + narration | Domenici et al. 2014 (n = 15 slashes, 240 fps; 6.2 ± 1.5 m/s, 131.6 ± 48.5 m/s²) | H | Holds (values are averages of peaks, ±37%) | Use | Telemetry: `Bill tip ~6 m/s • ~13 g`. Narration: "one of the fastest accelerations ever measured in a water animal." Label clearly as the **bill tip**, distinct from body speed (C13). |
| C8 | Two techniques: **tap** (one sardine, ~1 in 3 catches) vs **slash** (sweeps through many, ~1 in 10 catches) | Bill fact card only (Q5) | Domenici et al. 2014 (33% vs 10%) | H | Holds | Use | "A tap catches about 1 in 3; a slash about 1 in 10, but it hurts many fish at once." |
| C9 | Each attack hits at least ~2 sardines on average; when the bill touches a fish it almost always knocks off scales; slashes wound rather than kill | Ch3 slow-mo, Ch4 narration | Herbert-Read et al. 2016 (mean/median 2.0, a minimum; scales removed in 95% of *contacts*); Domenici et al. 2014 (immediate death never observed) | H | Weakened ("95% of attacks" overstated → 95% of contacts) | Use (≥2, wounds) / Hedge (95%) | "Each slash usually hits at least two sardines and knocks off scales. It wounds them instead of killing them." |
| C10 | Only ~1 in 4 attacks ends in a catch | Ch4 narration / telemetry | Herbert-Read et al. 2016 (51/210 = 24%) | H | Holds | Use | "Only about 1 attack in 4 ends with a catch." Telemetry may show a live `Catches / attacks` counter. |
| C11 | Sailfish mostly take turns, one attacker at a time (they usually back off if two go at once); wounded sardines are easier to catch, so scientists think hunting together helps everyone catch more | Ch4 narration (core claim) | Herbert-Read et al. 2016 (turn-taking observed; benefit from injury–capture correlation, ρ = 0.82, n = 7 schools, plus a simulation) | Turn-taking: H · Benefit: M | Holds (turn-taking) / Weakened (benefit is mostly model-based) | Use (turn-taking) / Hedge (benefit) | "Sailfish mostly take turns. Each slash leaves sardines hurt and slower, so scientists think hunting as a team helps everyone catch more." |
| C12 | Many sailfish favor attacking from one side; the tiny teeth on their bills wear more on one side; more one-sided hunters seem to catch more | Ch4 line, X-Ray pill on bill | Kurvers et al. 2017, *Current Biology* 27:521 (abstract + summaries; full text not read) | H (soft wording) | Holds (bill wear likely from separate specimens; side-match inferred) | Use (soft) | "Many sailfish have a favorite side to attack from, and the tiny teeth on their bills wear down more on one side." Pill: `Bill teeth • worn on one side` |
| C13 | **Myth-bust:** "110 km/h" came from anglers timing line pulled off a reel; it isn't a real swimming speed. Hunting bursts are estimated at ~7 m/s (~25 km/h); muscle physiology suggests a top speed of about 8 m/s (~30 km/h) | Ch4 closing card, fact card | Marras et al. 2015 (tail-beat-based estimate, ≤ 10 m/s in hunts); Svendsen et al. 2016, *Biology Open* ([PMC5087677](https://pmc.ncbi.nlm.nih.gov/articles/PMC5087677); 8.3 ± 1.4 m/s); reel-timing origin: [FishBio](https://fishbio.com/who-is-the-fastest-fish/) | H (substance) / M (origin story) | Holds in substance; details weakened (exact origin unconfirmed) | Use (myth-bust) / Hedge (origin) | "You may have heard 110 km/h. That number probably came from timing fishing line zipping off a reel. Scientists now think sailfish top out nearer 30 km/h." |
| C14 | First dorsal fin (the sail) has ~42–49 rays and is taller than the body is deep; adults commonly ~2–2.7 m, max ~3.4 m; the Cancún fish are smaller (~1.8 m with bill) | Fact card; hero scale | FishBase; FAO species catalogue; Domenici et al. 2014 | H | Mostly holds | Use | Fact card: "Its sail is taller than its body is deep." Hero staged at ~1.8–2 m. |
| C15 | Whether Atlantic and Indo-Pacific sailfish are one species is still debated (FishBase/WoRMS list two; recent genetics/ICCAT work favors one) | Name / fact card only | FishBase; WoRMS; McDowell 2002; ICCAT (Di Natale & Collette) | M | Weakened (original "most often one species" too confident) | Hedge | "Scientists still debate whether Atlantic and Pacific sailfish are one species or two." |
| C16 | Seabirds circling overhead mark bait balls; frigatebirds snatch from the surface (they don't dive or sit on the water) | Ch1 visual only | Angler and dive-operator reports (Marlin Mag; DAN "Mexico's Sardine Run") | M | Holds (visual only) | Use (visual only) | No narration. Frigatebirds only circle and swoop-snatch; never plunge or float. |
| C17 | February surface water off Isla Mujeres averages ~26 °C (monthly range ~25–27.5 °C) | Mission card TEMP, opening sonar label, main fact card (`~26°C`) | Satellite/in-situ climatologies: [seatemperature.info (Feb)](https://seatemperature.info/february/isla-mujeres-water-temperature.html) (avg 79.7 °F ≈ 26.5 °C, range 77.2–81.5 °F); [seatemperature.net (Feb)](https://seatemperature.net/monthly/isla-mujeres-sea-temperature-in-february-8587) (~26 °C) | M | Holds (spot-check, 2026-12-03: two independent climatologies agree; no primary-literature value found; added post-1c; **accepted by user 2026-12-03: "Accept C17, go"**) | Use (as `~26°C` in text; the shared Mission HUD TEMP tile renders every episode's value with one decimal, so it shows `26.0°C`) | `~26°C` |

- **Rules:** `To verify` blocks sign-off · Low confidence = hedged narration only, never telemetry/HUD numbers · Myths only as explicit myth-busting.
- **Adversarial check record:** 2026-12-03. Independent skeptical reviewer subagent with web research, told to refute every row; it read Domenici 2014 and Herbert-Read 2016 in full and the others via abstracts and summaries. **Changed:** C6 refuted as worded (0.28 s is the stealth phase *before* the slash) and rewritten; C4, C9, C11 and C15 weakened and hedged; C5's generalization cut; C13 rewritten (dropped the 11.45 m/s figure, which comes only from fastest-region muscle data in Svendsen 2016, in favor of the headline 8.3 m/s); C16 restricted to accurate frigatebird behavior. **Location wording:** "off Mexico's Yucatán / Caribbean coast", not "Gulf of Mexico". **Remaining caveat:** all behavior data come from one site and modest samples (n = 15–28 for kinematics), so the narration says "scientists filming sailfish off Mexico…" instead of stating them as universal.

## 5. Storyboard Thumbnails
- Inline SVG strip iterated in chat (v1 → v7 + Lefties & Righties); the signed-off version is saved as [`storyboard.svg`](./storyboard.svg) (approved 2026-12-03).
- Palette (v6, **house sunlight-zone water**, matching the app's other episodes; sampled from a user-supplied app screenshot on 2026-12-03, exact production values to be extracted into `preview-base.html` in 1b): sky `#77abca` → `#c8e4f1` → near-white horizon `#dfeeed`; **waterline reflection zone**: white surface line, muted back-wave band `#6baab6`, bright highlight `#7cc6d2`, then `#38a3b6` → `#2695a8` → `#1c8ca0` over ~25 px; water body `#1a7d93` → `#16697e` → `#14556b`; soft white sun shafts (~10–14% α). Sailfish back/sail near-black `#0b1220` / `#111827` with pale-blue rim light `#93c5fd` and black sail spots; silver flank `#e5e7eb` with dotted bars `#60a5fa`; attack flank `#020617` with orange spots `#fb923c` (C4). Sardines `#f8fafc` with dark backs `#334155`, gold glints `#fde047`, wounds `#fb7185`. Frigatebirds `#1e293b`. **Rule:** separate by brightness (mid-tone water, near-black fish, white dark-backed sardines); blue is an accent only.
- **Dimensional fish (v7, confirmed by user 2026-12-03: "Me gusta, me gusta :), Yes"):** countershading painted as a vertical body gradient (dark back → silver flank → white belly → shadowed underside), soft sun highlight along the upper flank, flank bars curved to wrap the body, far pectoral behind/darker vs near pectoral over/lighter, translucent backlit sail (`#0b1220` base → `#1e3a8a` → `#3b5bab` top) with radiating fin rays and a lit `#bfdbfe` edge, eye specular dot. **Depth haze:** distant sailfish smaller at ~45–70% opacity so they fade into the water; sardine balls layered as a dim small back layer + crisp front layer.
- Composition: Ch1 wide (pack around ball under the surface) · Ch2 tight side view (bill inside calm school) · Ch3 slow-mo arc (scale spray, replay pill top-center) · Ch4 wide rotation (one attacker, others waiting; shrinking scarred ball).

## 6. Open Questions
- [x] **Q1 — Name & place.** *Resolved 2026-12-03: "Sailfish", Isla Mujeres.* Nearly all the science is from **Cancún / Isla Mujeres (Atlantic side)**, while the idea is titled "Indo-Pacific Sailfish". Recommend: call it **"Sailfish"** (the species split is debated, C15, so the plain name avoids taking sides) and pin it at Isla Mujeres. Alternative: keep "Indo-Pacific" and set it in Baja / Magdalena Bay, but then the key behaviors are borrowed from Atlantic studies.
- [x] **Q2 — Third sardine-baitball episode.** *Resolved 2026-12-03: keep (a)–(d) and add a new signature beat, **"Lefties and Righties"** (C12).* Ep 9 and Ep 14 already use silver sardine balls, and Ep 9 has a replayed strike on them. Proposed differentiators: (a) a **pack of 6** hunters on screen (no other episode has a group of the same predator), (b) the **calm-school stealth** frame, (c) **wounding** shown as scale spray and pink marks that persist into Ch4, (d) a bright **Caribbean surface** palette with sails breaking the surface. Is that enough, or should the ball be de-emphasized further?
- [x] **Q6 — Prey naming.** *Resolved 2026-12-03: "sardines" in narration/callouts; "Round sardinella (*Sardinella aurita*), ~19 cm" on the fact card.* Narration says "sardines"; fact cards give *Sardinella aurita* (round sardinella / Spanish sardine). OK?
- [x] **Q3 — How the color change is shown.** *Resolved 2026-12-03: visual flash in Ch 2 + one hedged narration line (C4 approved wording).* It's real but observational (C4). Show it in natural view as a dark flash with hedged narration ("may be signaling the team"), or keep it purely visual with no narration?
- [x] **Q4 — Myth-bust placement.** *Resolved 2026-12-03: closing card in Ch 4.* A closing card in Ch4 (recommended), or open Ch1 with "you may have heard 110 km/h…"?
- [x] **Q5 — Tap vs slash.** *Resolved 2026-12-03: one clean slash in Ch 3; tap only on the bill fact card.* Show both (a short tap cutaway in Ch3), or keep Ch3 to one slash so the replay stays clean?

---

# Part B — Storyboard Preview (Stage 1b)

## 7. Preview Notes
- [`preview.html`](./preview.html) (210 lines) was started from `plans/episodes/preview-base.html` (approved 2026-12-03). Keys: `1–4` chapters, `X` X-Ray, `Z` exclusion zones, `M` mobile frame (390×844).
- **What it shows:**
  - Approved v6 water and sky with production light shafts and waterline.
  - 3D sailfish using the storyboard geometry: form shading, sun highlight, wrapping bars, near/far fins, a backlit sail that can be raised, and the dark attack flash with orange spots.
  - Tier B sardine balls (back and front layers, pink wounds) and Tier C hazed fish and frigatebirds that only circle.
  - Per chapter:
    - Ch 1: a pack of 6 around a small ball, with a hazed parent school behind.
    - Ch 2: close-up with the bill inside a calm school and a `NO FLINCH` badge.
    - Ch 3: Beat C slow-mo state with the replay pill at y≈106, a `HIT ×2` badge at y≥136, a vignette, scale spray, and the bill tip on a flattened ellipse.
    - Ch 4: L/R side badges (the active hunter bright and dark-flanked), a shrinking wounded ball, a straggler, and a `110 km/h? MYTH` badge.
  - Tier 4 card (128 px, rightMargin 156) per chapter, using only C7 and C10 numbers. Story Dock shows draft lines from the approved claim wording.
  - **X-Ray:** glass shell and cyan rim; spine, ribs and skull; rostrum with micro-teeth (full on one side, worn on the other); sail fin rays with crimson erector-muscle band; pelvic rays; gills `#fb7185`; iconic heart and aorta; brain; stomach. Five pills, all ≤ 32 characters: `Sail • may steady the bill`, `Bill teeth • worn on one side`, `♥ Heart`, `Gills • warm water`, `Stomach` (`• 1 sardine` in Ch 4).
- **What it intentionally does not do:** real-time physics, Beats A/B/D of the replay (only the Beat C state), real timing, audio, spotlights, or clickable targets.
- **Design points raised by the preview (for user feedback / 1c):**
  1. **Slash camera:** a sideways slash seen from the side shows as the bill shortening, with its tip tracing a flattened ellipse (as in Ep 13). The storyboard's fanned arc implied a vertical swing. The preview uses the physically correct foreshortening; confirm, or choose a top-down inset for Beat C.
  2. **L/R markers:** standing L/R labels on every hunter don't fit a canvas-callouts tier. Proposed: a Tier 3 badge that pops for < 4 s on the active attacker only, with the others dimmed or hidden.
  3. **Mobile:** the Story card (bottom 326 px) and the Tier 4 card leave a short strip of open water, so Ch 1 and Ch 3 need mobile-specific framing (action placed higher and further left), and possibly a smaller or hidden Tier 4 card on phones.
  4. **HUD clearance (production, not sailfish-specific):** pills and badges can land under the desktop side cards and the Story card. **Resolved 2026-12-03:** fixed in `plans/fixes/shipped/pill-clamp-hud-clearance/` and merged into `20261203`. `preview-base.html` and this `preview.html` were refreshed to the new clearance model.
- **Feedback received and changes made (2026-12-03):**
  1. Slash camera → user: *"show it from an angle or inset (the slash needs to be obvious as it is the golden shot)"*. Added a **top-view inset** to Ch 3 Beat C. It shows the body from above, the sail folded edge-on, and the bill sweeping a ±40° arc through the school, with motion ghosts, a dashed sweep arc and hit sardines turning pink. It sits at 340×210 px beside the action on desktop, and at 190×124 px above the Story card on phones. The main view keeps the accurate foreshortened bill.
  2. L/R markers → user: *"short pop up badge is good"*. Now a Tier 3 `LEFTY` / `RIGHTY` badge that pops on the active attacker only, fading in and out over 2.5 s (< 4 s); other hunters show no marker.
  3. Mobile → user: *"will go with your recommendation"*. On phones the action sits higher (Ch 2 at 34% and Ch 3 at 30% of height, Ch 1 shifted left), and the Tier 4 card shrinks to 96 px (rightMargin 124).
  4. HUD clearance → user: *"got it, we will fix it separately"*. Tracked in the fix spec `plans/fixes/pill-clamp-hud-clearance/` (branch `claude/xenodochial-cerf-3eaeb4`, awaiting review).

---

# Part C — Production Spec (Stage 1c, the Stage 2 contract)

- **Code IDs (proposed):** `RareEpisodeId` `'sailfish_invisible_sword'`. Clickable `EpisodeFeatureId`s: `sailfish_sail`, `sailfish_bill`, `sailfish_pack`, `sailfish_sardines`. Replay evaluator: `evaluateSailfishSlash(strikeU)`.
- **Hero:** a ~1.8–2 m sailfish (C14), a **lefty** (it attacks from its left, and its bill teeth are worn on the left), seen side-on. The pack has 6 hunters with mixed preferences: 3 lefties and 3 righties.

## 8. X-Ray Plan
Follows `x-ray-spec.md` (5 layers). Geometry follows the approved `storyboard.svg` and `preview.html` (body units: bill tip ≈ +102, tail fork ≈ −64).
- **Layer 1, glass shell:** skin fades by `1 - 0.74 * xa` into a glass hull `rgba(92,132,172,.26)` with the cyan rim `rgba(138,232,255,.78)` around the body, sail, tail and fins. The sail is a translucent glass panel `rgba(66,114,158,.40)` with the same rim.
- **Layer 2, thermal wash:** **none.** Sailfish do have a cranial heater, but the swordfish (Ep 13) already makes it the star, so it's left out to keep the stories distinct (Decision Log).
- **Layer 3, skeleton** (ice-white `rgba(226,244,255,.55–.62)`):
  - skull ellipse with jaw
  - segmented spine that follows the live tail beat
  - 7 flexing ribs
  - **rostrum (bill bone)** in brighter bone `rgba(226,244,255,.82)`, articulated with the slash yaw, with **micro-teeth** ticks along it: full-length on the right, short and worn on the left (C12; the hero is a lefty)
  - **sail fin rays** (about 12 drawn, visual only; the ray count is not claimed on screen)
  - pelvic and pectoral fin rays
  - caudal fork
- **Layer 4, organs:**
  - iconic heart `#ff3b5c` with glow, pulsing on `state.time`
  - aorta `rgba(244,63,94,.82)` running from the heart along the spine to the tail and up to the brain
  - 3–4 gill arches `#fb7185` (warm surface water)
  - brain `rgba(255,130,160,.85)`
  - stomach outline `#4ade80` that fills from 0 to 1 when the hero catches its sardine in Ch 4
  - **sail erector-muscle band** in red muscle `rgba(159,18,57,.75)` along the sail base
  - dorsal red-muscle band `rgba(159,18,57,.75)`

  Together these cover more than half the body, which meets the completeness rule.
- **Layer 5, organ pills** (5 pills, all ≤ 32 characters, `drawXrayOrganPills()`):

| Pill text | Chars | Points to | Color | Claim |
| :--- | :--- | :--- | :--- | :--- |
| `Sail • may steady the bill` | 26 | Sail rays + erector band (mid-sail) | `#e2f4ff` (bone) | C3 (hedged) |
| `Bill teeth • worn on left` | 25 | Rostrum micro-teeth (60% along bill) | `#e2f4ff` (bone) | C12 |
| `♥ Heart` | 7 | Heart | `#ff5c7c` | none (no bpm: there is no sourced value for sailfish) |
| `Gills • warm water` | 18 | Gill arches | `#fb7185` | Color semantics only |
| `Stomach • 0 sardines` → `• 1 sardine` | 20/19 | Stomach | `#4ade80` | Live state |

- **Thermal wash:** none (see Layer 2).

## 9. Callouts & Telemetry Plan
Clearance follows the **live-HUD model** in `canvas-callouts-spec.md` §2 (fix `plans/fixes/shipped/pill-clamp-hud-clearance`, merged 2026-12-03). All Tier 1 pills go through the shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`) via `drawXrayOrganPills(..., { exclusions })`. Tier 2–3 callouts and badges stay clear of the same live HUD:
- The pill box stays inside `[topInset + 8, H − bottomInset − 8]`.
- It is pushed ≥ 8 px out of every obstacle: mission and expedition cards, the Gemini FAB, and the sailfish's own canvas exclusions (the **Hunt Card rect**, plus the **top-view inset rect** during Ch 3 Beats B–D).
- If the band collapses, no pills are drawn.
- There is **no full-height `rightMargin` strip.**

| Tier | Text (≤ 32 chars) | Chapter(s) | Anchor / placement | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 — Organ pill | The 5 pills in §8 | All (X-Ray on) | Hero organs | `drawXrayOrganPills(..., { exclusions })` |
| 2 — Environmental | `Small school • split off` | 1 | Herded ball | C2 |
| 2 — Environmental | `Big school` | 1 | Hazed parent school | Visual |
| 2 — Environmental | `Bill tip • inside school` | 2 | Bill tip | C5 |
| 2 — Environmental | `Wounded sardine` | 4 | Straggler | C9 |
| 2 — Environmental | `TOP VIEW` (inset caption) | 3 (Beats B–C) | Inside the inset's top-left corner | The inset is a scene element, not a callout |
| 3 — Story-beat badge (≤ 5 words, < 4 s) | `NO FLINCH` | 2 | Above the bill tip | C5 |
| 3 — Story-beat badge | `1.0× REAL SPEED • SLASH` | 3 (Beat A) | Upper safe zone | high-speed-replay spec |
| 3 — Story-beat badge | `↺ REWIND` | 3 (Beat B) | Top-centre, y ≈ 106 | With `rewindFlash` |
| 3 — Story-beat badge | `↺ SLOW-MO REPLAY` | 3 (Beat C) | Top-centre, y ≈ 106 | Persists through Beat C by spec (exempt from the < 4 s rule) |
| 3 — Story-beat badge | `HIT ×2` | 3 (Beat C, at contact) | y ≥ 136, near the tip | C9 |
| 3 — Story-beat badge | `LEFTY` / `RIGHTY` | 4 | Above the **active** attacker only; 2.5 s pop | C12 |
| 3 — Story-beat badge | `110 km/h? MYTH` | 4 (final beat) | Upper safe zone, centre | C13 myth-bust |
| 4 — Telemetry card "Hunt Card" | Ch 1 `PACK • 6 hunters`; Ch 2 `STEALTH • Sardines reacting: 0`; Ch 3 `BILL TIP • ~6 m/s • ~13 g (avg peak)`; Ch 4 `TEAM HUNT • attacks / catches` (live counter, ending at about 1 in 4) | All | Right edge, `128 px` desktop / `96 px` phone. A pure `sailfishHuntCardRect(w, h)` is used both to draw it and as an `exclusions` rect (no `rightMargin` strip) | Numbers from C7 and C10 only. Ch 4 counter: e.g. 4 attacks, 1 catch |

**Top-view inset (Ch 3, the golden shot):** a rounded panel, up to 340×210 on desktop / 190×124 on phones. On desktop/tablet its placement is adaptive (Decision Log, Stage 2 review): beside the action and left of the Hunt Card at y = 258, shrunk to fit (min 150 px wide), or else below the action and the Hunt Card; on short windows with room for neither, it takes the Hunt Card's column and the Hunt Card fades out while the inset is visible. It never covers the sardine ball or the hero, and never overlaps a visible Hunt Card. On phones it sits above the Story card. It shows a dorsal view of the hero with the sail folded edge-on, and the bill sweeping a ±40° arc through the school (dashed arc, 6 motion ghosts, sardines turning pink on contact). It is driven by the **same** `evaluateSailfishSlash(strikeU)` as the main view. It fades in at Beat B, stays through Beat C, and fades out in Beat D. While visible, its rect (`sailfishTopViewRect(w, h)`) is passed as an `exclusions` rect, so no pill or badge lands on the golden shot.

## 10. On-Paper Narration Timing
`Est. clip = words ÷ 1.3 words/s`. Target headroom `≥ 3.0 s` per chapter. All lines use the approved claim wording (§4).

| Ch | Narration text | Words | Est. clip (s) | Planned chapter (s) | Est. headroom (s) | Claims used (C#) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | "Winter, off Mexico's Yucatán coast, a team of sailfish hunts sardines near the surface. They cut a small group away from the big school. Up go the sails!" | 28 | 21.5 | 25 | 3.5 | C1, C2, C3 (sail raised) |
| 2 | "The thin bill can slip right into the school, and the sardines don't seem to notice it. Scientists think the raised sail may help keep the sailfish steady. Divers have seen sailfish flash darker before an attack. Nobody knows why yet." | 41 | 31.5 | 35 | 3.5 | C5, C3 (hedged), C4 (hedged) |
| 3 | "Slash! Blink and you missed it. Let's rewind and slow it down. The bill tip whips sideways at about 13 g, one of the fastest accelerations measured in a water animal. Each slash usually wounds at least two sardines." | 39 | 30.0 | 34 | 4.0 | C6, C7, C9 |
| 4 | "Sailfish mostly take turns, and many have a favorite side. Only about 1 attack in 4 ends with a catch, but wounded sardines are slower, so scientists think teamwork helps everyone. And 110 kilometers per hour? Probably a fishing-reel myth. Scientists think sailfish top out nearer 30." | 47 | 36.2 | 40 | 3.8 | C11, C12, C10, C13 |

- **Total:** 134 s (within the pacing standard; no upper cap).
- **`EPISODE_STORY_CLOCKS` plan:** none at first. `chapterBoundariesSec = [25, 60, 94]` (end 134) is authored directly to these planned durations, so the storyboard runs at 1:1. If the real WAVs come in longer than estimated, stretch only the affected chapter with an `EPISODE_STORY_CLOCKS` entry that keeps ≥ 3.0 s (`tests/narration.test.ts` decides).
- **Story beats per chapter (spotlight anchors):**
  - Ch 1: pack forms (0–8 s) → split-off and herd up (8–18 s) → sails flare (18–25 s).
  - Ch 2: close approach (25–35 s) → bill inside a calm school with `NO FLINCH` (35–48 s) → dark flash (48–60 s).
  - Ch 3: the replay (60–82.4 s) → drifting scales and wounded sardines (82.4–94 s).
  - Ch 4: turn-taking cycle with LEFTY/RIGHTY pops (94–118 s) → hero's catch, stomach fills (118–126 s) → myth badge (126–134 s).
- **High-speed replay plan** (high-speed-replay spec; one slash, Ch 3 starting at 60 s):

| Beat | Window (s, chapter-relative) | What happens |
| :--- | :--- | :--- |
| A — 1.0× real speed | 0.0–0.8 cocked (bill inside the school, continuing Ch 2's pose) · 0.8–1.0 slash (`strikeU 0→1` in **0.2 s**) · 1.0–3.4 aftermath hold | Motion-blur fan behind the bill, a crisp whoosh-snap SFX, a spray of scales. Badge `1.0× REAL SPEED • SLASH`. The narration "Slash! Blink and you missed it." lands here. |
| B — ↺ Rewind | 3.4–4.4 | `strikeU 1→0`, cyan `rewindFlash`, reverse-sweep SFX, `↺ REWIND` pill. Top-view inset fades in. "Let's rewind and slow it down." |
| C — ↺ Slow-mo replay | 4.4–18.4 (14 s, i.e. 70× slower) | `strikeU 0→1` replayed in the main view **and** the top-view inset. `↺ SLOW-MO REPLAY` pill, vignette, time-stretched SFX, `HIT ×2` at contact. The Hunt Card shows `~6 m/s • ~13 g`, and X-Ray shows the rostrum and teeth. The narration on 13 g lands here. |
| D — Back to live | 18.4–22.4 | Overlays and inset clear. C⁰ settle into the scale-drift beat (22.4–34 s). |

  - **Real slash duration 0.2 s (stylized, not shown on screen):** derived from C6's turning rate (~575 °/s) over the drawn ±40° (80°) sweep, about 0.14 s, plus ease-in/out. Per C6, no duration number appears on screen.
  - **`evaluateSailfishSlash(strikeU)`** is pure. It returns bill yaw (−40° → +40°, eased), tip position on the flattened side-view ellipse, the matching top-view angle, head yaw, contact flags for the two hit sardines, and scale-spray emission. Beats A and C both call it, with no frame buffers.

## 11. Standards Compliance
For each standard: how the design meets it (in 1c), then ticked in Stage 2 once verified. Mark a whole standard `N/A — <reason>` only if its scope genuinely excludes this feature.

### 11.1 Radiographic X-Ray — [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md)
How the design meets it: all 5 layers per §8. The star is the **bill as a tool** (rostrum + one-side-worn micro-teeth) and the **sail as a stabilizer** (fin rays + erector band). There is no thermal wash, to stay distinct from Ep 13. Five pills, all ≤ 32 chars. The skeleton, gills, heart, aorta, brain and stomach cover more than half the body.
- [x] Glass shell + cyan rim: skin fades (`1 - 0.74 * xa`) into translucent glass with `rgba(138, 232, 255, 0.78)` rim — no opaque FLIR skin.
- [x] Articulated skeleton: skull/jaw, segmented spine, ribs, fin/limb bones present and moving with live kinematics.
- [x] Connected organs: iconic `#ff3b5c` heart + glow wired into a vessel/aorta; lungs or gills present; species-unique organs highlighted.
- [x] Consistent color semantics: crimson → icy blue for cold/vasoconstriction; thermal washes low-alpha (`≤ 0.28`) behind organs.
- [x] Biological completeness: no more than 50% of the body left blank in X-Ray.
- [x] Museum-diagram organ pills: `10.5px Nunito` dark-navy pills, colored `1px` border, dotted leaders, pinpoint dots, safe HUD margins, vertical anti-overlap.
- [x] Natural view unaffected: X-Ray off restores the exact natural creature; nothing drawn at `xrayAlpha <= 0.02`.

### 11.2 On-Canvas Callouts — [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md)
How the design meets it: every message in §9 has a tier. Pills use the shared live-HUD `layoutXrayOrganPills()`. The Hunt Card (128/96 px) and, in Ch 3, the top-view inset are rect `exclusions`, with no `rightMargin` strip. The replay pill is at y ≈ 106 on desktop and below the mobile telemetry bar on phones, with `HIT ×2` at y ≥ 136. LEFTY/RIGHTY are < 4 s pops. Labels render in the now-bundled Nunito.
- [x] Every on-canvas message belongs to one of the 4 tiers (no ad-hoc prose banners).
- [x] Shared helpers used: `renderLabelPills()` / `drawXrayOrganPills()`.
- [x] Zero ad-hoc X-Ray banners or unboxed floating vitals; no Story Dock duplication; pills `≤ 32` chars.
- [x] Bundled fonts only (`Nunito` / `Outfit`).
- [x] Live-HUD clearance via the shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`): pill box in `[topInset + 8, H − bottomInset − 8]`, pushed ≥ 8 px out of side cards / FAB / Tier 4 rects, `≥ 22 px` anti-overlap, never drawn under HUD; Tier 2–3 also clear the live HUD; pills always upright.
- [x] Tier 4 rect helper: every side card exports a `…Rect(w, h)` helper passed as `exclusions` (no full-height `rightMargin`).
- [x] Safe margins verified at `1280×800`, `768×1024` and `390×844`, in every chapter.
- [x] Pill-layout invariants green in `tests/simulation.test.ts`.

### 11.3 Pacing & Continuity — [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md)
How the design meets it (link §10): every chapter has ≥ 3.5 s estimated headroom (134 s total). Boundaries are authored 1:1, with story-clock stretch only if the real WAVs require it. Tail beat, sail flutter, sardine milling, light shafts and heart pulse run on `state.time`. Ch 2 → Ch 3 continuity: Ch 3 opens on Ch 2's final pose (bill inside the school). Ch 3 → Ch 4: Beat D settles before the seam.
- [x] Headroom: every chapter `≥ 3.0 s` over its WAV (`tests/narration.test.ts`).
- [x] Story clock: `EPISODE_STORY_CLOCKS` matches `chapterBoundariesSec`, strictly increasing, round-trips.
- [x] Fluid with and without voice: completes with `narratorBusy` false/true with zero stalls at `1×`.
- [x] Living motion driven by `state.time`, never solely by `ep.elapsed` (no frozen ocean on boundary holds).
- [x] $C^0$ continuity: zero position/depth/pitch/morph jumps at every chapter seam (`tests/simulation.test.ts`).

### 11.4 High-Speed Replay — [`high-speed-replay-spec.md`](../../../../rules/standards/high-speed-replay-spec.md)
Applies? **Yes**: the bill slash is ~0.2 s (well under 0.5 s; C6). Plan in §10: Beats A (0–3.4 s), B (3.4–4.4 s), C (4.4–18.4 s, 70× slower, plus the top-view inset), D (18.4–22.4 s), all through one `evaluateSailfishSlash(strikeU)`. The narration calls out "Blink and you missed it… let's rewind".
- [x] Single pure evaluator: Beats A and C share one `evaluate<Action>(strikeU)`, `strikeU ∈ [0, 1]`.
- [x] Beat A: `1.0×` real speed with motion-blur streak, crisp SFX, `≥ 2.0 s` aftermath hold.
- [x] Beat B: smooth `u: 1 → 0` rewind scrub with cyan `rewindFlash` and rewind pill.
- [x] Beat C: top-center `↺ SLOW-MO REPLAY` pill (HUD-safe; hit badges at `y ≥ 136`), vignette, separated SFX/telemetry.
- [x] Beat D: clean $C^0$ settle back to live; narration calls out the rewind beat; `≥ 3.0 s` headroom.

### 11.5 Platform & UX — [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md)
How the design meets it (list the actual content):
- **Chapters:** `Raise the Sails` · `The Invisible Sword` · `Blink — Slash!` · `Lefties & Righties`. Boundaries `[25, 60, 94]`, end 134 s.
- **Atlas pin:** `name: 'Off Isla Mujeres'`, `region: 'Yucatán Channel, Mexican Caribbean'`, `lat: 21.6`, `lon: -86.6`, `targetZoom: 3.2`, `whyHere: 'Each winter, sardine schools gather 30–70 km off Cancún and Isla Mujeres, and groups of sailfish hunt them right at the surface. Scientists filmed the bill-hunting and turn-taking here.'` This falls inside `classifyAtlasCluster` → **`gulf_florida`**, so update that cluster's `subtitle`, e.g. *"Brine lakes, the Gulf Stream twilight zone & Caribbean sailfish"*, and add test parity.
- **Summary modal:** `sumPrey`: "Round sardinella (sardines)" · depth `0–5 m` · `sumSpotted`: location region.
- **Clickable targets (4)**, each with a fact card, mini-portrait and "Ask Gemini…":
  - `sailfish_sail`: sail as a stabilizer, C3/C14
  - `sailfish_bill`: tap vs slash, ~13 g, micro-teeth, C7/C8/C12
  - `sailfish_pack`: turn-taking and lefties/righties, C11/C12
  - `sailfish_sardines`: round sardinella, ~19 cm, wounds not kills, C9/C10
- **Gemini:** `'sailfish_invisible_sword'` in `VALID_EPISODE_KINDS`. Scene chips: "Is the 110 km/h speed real?", "Why don't sardines see the bill?", "Why do sailfish take turns?". Three chips per target, drawn from that target's claims.
- **12 spotlights (3 per chapter):**
  - Ch 1: `pack`, `small_school`, `sails_up`
  - Ch 2: `bill_tip`, `calm_school`, `dark_flash`
  - Ch 3: `slash_arc`, `top_view`, `scale_spray`
  - Ch 4: `active_attacker`, `wounded_straggler`, `myth_badge`
- **Story Dock / Archive / controls / once-only completion and chime:** standard platform wiring, nothing species-specific.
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
How the design meets it (list every actor with its tier):
- **Tier A:** the hero sailfish. Countershading body gradient, sun highlight, flank bars that wrap the body, near/far pectoral and pelvic fins, eye specular, a **backlit translucent sail** (rays + lit edge), and the attack flash (dark flank + orange spots, C4).
- **Tier B:** the other 5 pack hunters (same model with lighter detail, hazed by distance), the herded sardine ball (back and front layers, dark-backed silver sardines, pink wounds) and the wounded straggler. Sardines use **cached sprites** (> 20 individuals).
- **Tier C:** the big parent school (hazed, α ≈ 0.35), distant sailfish (α 0.45–0.75) and frigatebirds (circle only, never dive or float, C16).
- **Scene:** the approved v6 water gradient, production light shafts and Snell band, and the waterline reflection band with the sky. One light source: the sun, high and to the upper right (matching the production light-shaft slant); eye speculars, back rim light and sail edge all agree. Stage 2 verification (2026-12-03) added the body rim light, the near pectoral fin, two-pass back→front sardine layering, and a facing-independent eye specular.
- [x] Tier map: each actor listed with its tier (A Hero / B Supporting / C Background).
- [x] Tier A hero: form shading (real countershading where present), highlight/rim light, body-wrapping markings, near/far appendages, eye specular, transmitted light on translucent parts.
- [x] Tier B supporting actors: body shading plus back/front layering for groups; individuals visible against the water.
- [x] Tier C background: depth haze (smaller, lower contrast, fading toward the water color).
- [x] Scene depth: water depth gradient, light shafts in sunlit scenes, waterline reflection band where the surface shows; dark scenes use ambient/bioluminescent light, not fake sun.
- [x] Readability: every silhouette clear against the water at `1280×800` and `390×844`.
- [x] One consistent light source for all highlights and shafts.
- [x] X-Ray compatible: shading fades with the skin (`1 - 0.74 * xa`); X-Ray off restores the exact natural view.
- [x] Performance: crowds (`> ~20`) use cached sprites or shared gradients.

### 11.x New standards
Any standard added to `rules/standards/` after this template was last updated must be added here as its own subsection before 1c sign-off.

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)

_Stage 2 implemented 2026-12-03; post-implementation review fixes complete; archived 2026-12-03 ("Verified, archive it")._

## 12. Verification Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | **Passed** (210/210 after review fixes; 204/204 at Stage 2) | 2026-12-03 | Includes `tests/narration.test.ts` (≥ 3.0 s headroom on all 4 WAVs), `tests/simulation.test.ts`, & `tests/standards-sync.test.ts` |
| Live browser check (deep links, `Esc`, Back/Forward, zero console errors) | **Passed** | 2026-12-03 | Verified `1280×800` & `390×844`, Ch 1–4, `X` X-Ray pills, fact card & `Esc`, zero console/page errors |
| `/audit-me plans/episodes/episode-20-sailfish 20261203 http://localhost:8123` | **Passed — no open Must-Fix** | 2026-12-03 | Round 1: 6 Must-Fix (fixed in `7fee339`). Re-run on a clean tree at `5f9c016`: live at 1280×800 & 390×844, Ch 1–4, X-Ray, completion modal, `Esc` hierarchy, Back/Forward — no Must-Fix; Nice-to-Haves deferred to `nice-to-have-fixes.md` |
| `/grill-this 20261203` | **Passed — no open Must-Fix** | 2026-12-03 | Round 1 findings fixed in `7fee339`. Re-run on a clean tree at `97006c8`: 1 new Must-Fix (short-window inset) fixed in `5f9c016`; rest deferred to `nice-to-have-fixes.md` |
| Shipped narration/callouts/telemetry match §4 claims table | **Verified** | 2026-12-03 | Matches §4 & §10 verbatim |
| All §11 checkboxes ticked (or `N/A` with reason) | **Done** | 2026-12-03 | §11.1–11.6 ticked; §11.6 verified live at 1280×800 & 390×844 (natural + X-Ray) after adding rim light, near pectoral, back→front sardine layering, and facing-independent eye specular |

## 13. Post-Implementation Findings
| Finding | Source (audit / grill / user) | Resolution | Status |
| :--- | :--- | :--- | :--- |
| **Must-Fix:** Ch 4 catch credited to undrawn pack member #4; hero's extra attack uncounted; only 4 of 6 hunters drawn | grill + audit | Hero is the 4th attacker and lands the catch at 118.5 s; all 6 hunters drawn (`SAILFISH_CH4_ATTACK_ORDER`, `SAILFISH_HERO_CATCH_SEC`); test added | Fixed |
| **Must-Fix:** Spotlight rings ~0.06·w off target (resolver assumed `anchorX = w/2`; scene size never synced, height fixed at 800) | grill + audit | Resolver inverts the real mapping (`cameraX + sx`); renderer writes live `sceneWidthPx/HeightPx` each frame; projection test added | Fixed |
| **Must-Fix:** `REQUIREMENTS.md` had no Episode 20 entry | audit | Entry added after Episode 19 | Fixed |
| **Must-Fix:** On-screen claims outside §4 (`25.5°C`, "so they take turns", mixed-pack predictability, `~42–49` fin rays) | grill + audit | `~26°C` with new row C17; Ch 4 story and pack card use C11 wording; sail card uses C14 wording | Fixed (C17 accepted by user 2026-12-03; HUD tile shows `26.0°C`) |
| **Must-Fix:** Top-View Inset covered the sardine ball during slow-mo; spotlight badges overlapped the inset and Hunt Card | audit | Adaptive inset placement (§9); spotlight badges avoid `getEpisodeCanvasExclusions()` rects; placement test across 5 viewports | Fixed |
| **Must-Fix:** Tier 2 labels missing (`Small school • split off`, `Big school`, `Bill tip • inside school`, `Wounded sardine`) | grill + audit | `drawSailfishEnvLabel()` draws leader + boxed label, clear of Hunt Card / inset; label boxes are passed to `layoutXrayOrganPills` as exclusions so pills never cover them | Fixed |
| Spotlight badge text leaks claim ID: `Dark Flank Flash (C4)` | grill | — | Deferred → [nice-to-have-fixes.md](./nice-to-have-fixes.md) |
| Clicking the hero opens the pack card; Ch 4 pack hit area on empty water | grill + audit | — | Deferred → [nice-to-have-fixes.md](./nice-to-have-fixes.md) |
| Hero LEFTY badge overlaps X-Ray pills; Tier 3 badges use fixed clamps, not live-HUD exclusions | audit | — | Deferred → [nice-to-have-fixes.md](./nice-to-have-fixes.md) |
| Hero catch visible only via X-Ray stomach fill | audit | Hero now flashes dark as the active attacker; no lunge yet | Deferred → [nice-to-have-fixes.md](./nice-to-have-fixes.md) |
| Copy nits: `↺  SLOW-MO REPLAY` double space; "Serrated Bill"; summary "Key Phenomenon" shows prey | grill + audit | — | Deferred → [nice-to-have-fixes.md](./nice-to-have-fixes.md) |
| Completion chime gain +~70% and lazy `AudioContext` init affect all episodes (outside this design's scope) | grill | — | Deferred → [nice-to-have-fixes.md](./nice-to-have-fixes.md) |
| Top bar shows "Polar Surface / Polar Sunlight" and "Bull Sperm Whale • Southern Ocean" during the episode (comes from the recommended diver; other episodes too) | audit | — | Deferred → [nice-to-have-fixes.md](./nice-to-have-fixes.md) |
| **Must-Fix (grill re-run):** On short windows (960×540, 1024×600, 800×600) the inset fallback covered the Hunt Card (and at 800×600 the sardine ball) | grill | Short-window fallback takes the Hunt Card's column and fades the card (Decision Log); placement test now covers 14 viewports incl. short windows; layout cached per viewport | Fixed |
| Pack spotlight badge (`Yucatán Pack • 6 Hunters`) partly hidden under the Expedition card; spotlight badges do not know the DOM side cards (likely affects other episodes) | audit + grill | — | Deferred → [nice-to-have-fixes.md](./nice-to-have-fixes.md) |
| On short windows (e.g. 960×540) the DOM mission card on the left covers part of the zoomed Ch 2–3 hero (framing is not short-window aware; not caused by the inset fix) | grill re-run (live) | — | Deferred → [nice-to-have-fixes.md](./nice-to-have-fixes.md) |
| Tests: pill test covered Ch 1 only; spotlight test tautological | grill + audit | Pill test now covers Ch 1 + Ch 3 at 1280×800, 768×1024, 390×844; spotlight projection test added | Fixed |
| Doc: §12 claimed §11 fully ticked; Part D heading stale | grill | §12 and Part D heading corrected; §11.6 verified and ticked (rendering gaps fixed: rim light, near pectoral, sardine layering, eye specular) | Fixed |
