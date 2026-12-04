# Hero Diver: Leatherback Sea Turtle (*Dermochelys coriacea*) — "The Jelly Paradox"

> **How to use this template:** Copy to `plans/FUTURE_EPISODES/<slug>/DESIGN.md` at the start of Stage 1a. This file is the **single source of truth** for the feature: Stage 2 implements exactly what it specifies, verification checks against it, and archival requires it to be complete. Fill each Part only during its own sub-step (see `AGENTS.md`); leave later Parts as `_Pending (1b)_` / `_Pending (1c)_`.
>
> **Links:** Standard links below resolve from `plans/FUTURE_EPISODES/<slug>/DESIGN.md` (where copies live), not from this template file.
>
> **Standards mirror rule:** Part C §11 repeats the checklists of every file in `rules/standards/`. The standard files are authoritative: if a standard is added or changed, update this template in the same change. If a mirror line and its standard disagree, the standard wins.

## Status & Sign-Off Log

| Gate | Status | Signed off by / date | User's words | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1a — Concept & Science | **Approved (Amendment 1)** | User, 2026-12-04 | "Yes, all approved" (after "Accept all defaults" for Q3–Q6) | Originally approved 2026-12-04 ("Yes, if you are good from your perspective, lets hop on to the next stage (1b)"); Amendment 1 story spine + science fixes + re-check |
| 1b — Storyboard Preview | **Approved (Amendment 1)** | User, 2026-12-04 | "Yes, all approved" | Originally approved ("Lets go to 1C. I approve 1B.", commit `03766a9`); preview + storyboard captions updated |
| 1c — Production Spec (Phase 1 complete) | **Approved (Amendment 1)** | User, 2026-12-04 | "Yes, all approved" | Originally approved (commit `8501549`); §8–§12 rebuilt. Commit: `diver-a-leatherback-turtle: 1c approved (amendment 1)`. Stage 2 awaits "Implement `diver-a-leatherback-turtle`" |
| Stage 2 — Implemented (Phase 2) | **Implemented** | Agent, 2026-12-04 | "Ok. lets start the implementation :)" | 281/281 tests green; branch `20261204-diver-a-leatherback-turtle_impl` |
| Archival | **Archived** | User, 2026-12-04 | "Verified , acrhive it please" | Archived to `plans/IMPLEMENTED_EPISODES/diver-a-leatherback-turtle/` (282/282 tests green; live browser verified at `1280×800` & `390×844`) |

- **Slug:** `diver-a-leatherback-turtle` · **Diver ID (`DiverSpecies`):** `'leatherback'` · **Branch:** `20261204-diver-a-leatherback-turtle`
- **Files in this folder:** `DESIGN.md` · `storyboard.svg` (1a, captions refreshed in Amendment 1) · `preview.html` (1b, from `preview-base.html`)

## Decision Log
Read this first when resuming. One line per decision. A logged decision is reopened only if the user reopens it, or if new evidence (e.g., an adversarial verdict) contradicts it — then flag it to the user; never change it silently.

| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| Pre-2026-12-04 | Pre-template | Core Hero Diver concept: figure-8 wing flight, `+18°C` gigantothermy + countercurrent flipper heat exchangers, compressible leathery carapace, esophageal papillae jellyfish ratchet, shallow pelagic rest mode | Deep upside-down REM sleep spiral like elephant seal | Leatherbacks do not perform deep seal-style sleep spirals |
| 2026-12-04 | 1a (migration) | Build all 3 Hero Diver experiences (`normal`, `deep`, `sleep`) | Single-mode Rare Ocean Episode | User explicitly requested all 3 Hero Diver modes |
| 2026-12-04 | 1a (Q1, user) | Atlas pin: **Off Nova Scotia, Canada (`43.5°N, 64.5°W`)** | Monterey Bay / California coast | Too many stories already off California; classic lion's mane foraging & cold-water contrast |
| 2026-12-04 | 1a (Q2, user) | Rest mode framed as **"Calm Pelagic Rest"** | Deep seal-style REM spiral; silent rest | Open-ocean leatherbacks rarely stop swimming for long |
| 2026-12-04 | 1a (Q3, user) | Distinct deep-mode prey from normal-mode prey | Same shallow prey in deep mode | Visually distinct glowing targets for Deep mode |
| 2026-12-04 | Amendment 1 (user request: "Yes, draft them") | **Story spine = "The Jelly Paradox"**: a ~600 kg reptile crosses an ocean to live on food that is mostly water; the throat ratchet is the signature moment and a jelly tally (`n of ~200 today`) carries the story | Generic Surface → Descent → Hunt → Ascent loop with no signature beat | Review found no signature moment; the paradox is already backed by C5/C9 and is unique among shipped divers |
| 2026-12-04 | Amendment 1 (new evidence, flags Q3/Q1) | **Normal mode = Nova Scotia shelf, `~10–100 m`** (was `40–250 m`); **Deep mode = open Atlantic on migration, `600–1,200 m`**, Tier 2 label `Open Atlantic • on migration` | Deep dives set on the Nova Scotia shelf | Shelf is `< 200 m`; shelf foraging dives are usually shallower than `~50 m` (C10); `> 300 m` dives happen mostly in transit and stop on foraging grounds (C1); the record was off Cape Verde (C1) |
| 2026-12-04 | Amendment 1 (new evidence, reopens Q3) | Deep-mode prey **siphonophores & crown/helmet jellies → glowing pyrosomes** (hedged, C11) | Siphonophores (no source); keeping a bell-jelly shape for them | Pyrosomes are a documented leatherback food and are glowing, vertically migrating colonies; siphonophores had no claims row, and the preview drew them as bell jellies (wrong body plan) |
| 2026-12-04 | Amendment 1 (adversarial C2/C3 contradiction) | Warmth credited to **size, fat and swimming (C2)**; exchangers only **recycle** heat (C3). Heart pill loses `+18°C`; `+18°C` moves to a Tier 2 pill | `♥ ~17 bpm • +18°C` pill; narration "flipper heat exchangers keep its core 18 degrees warmer" | Old wording repeated the exact misattribution the 1a adversarial pass separated |
| 2026-12-04 | Amendment 1 (C7 scope) | Heart-rate numbers on the fact card only (with "measured near nesting beaches"); **no bpm in narration or pills** (HUD tightened by the re-check, next row) | `17 → 25 bpm` in ascent narration | C7 was measured on internesting females in warm tropical water, not cold-water foragers |
| 2026-12-04 | Amendment 1 (C8 scope) | Rest badge `Resting drift`, **no `z z z`**; rest soundscape = neutral water ambience only | `z z z` sleep badge; "North Atlantic chirps" | Evidence supports calm drifting, not sleep; soundscape standard forbids unbacked animal calls |
| 2026-12-04 | Amendment 1 | Cut: lungs `100% → ~12%` (HUD lung volume derives from pressure instead), "hundreds of" spikes, surface sun-basking warm-up | Keep as flavour | No claims rows / weak evidence |
| 2026-12-04 | Amendment 1 (1c wiring) | Narration rebuilt on the real `DIVER_SPECS.narration` shape (`launchCue`, `sleepCue`, `returnCue`, `huntCue.pelagic/benthic`, depth-keyed `milestoneCues`); timing gate = minimum depth gap between cue triggers at the planned descent speed | Per-phase "windows" (`~18–22 s`) and `tests/narration.test.ts` coverage | Hero Diver cues fire on depth/events, not chapters; `tests/narration.test.ts` checks episode chapters only |
| 2026-12-04 | Amendment 1 (adversarial re-check) | HUD heart rate = trend word, no bpm; `95 %` water cut; deep narration says "chasing jellies that sink deep by day" | Live bpm from C7 in HUD; "perhaps hunting for glowing prey" | Re-check: C7 has no cold-water data; no source for `95 %`; C12 hypothesis says nothing about glow |
| 2026-12-04 | Amendment 1 (Q3–Q6, user) | Pyrosome deep prey; Deep mode as labelled migration side-trip; on-screen `n of ~200` tally; pink-spot fact-card line (hedged) | Siphonophores; dropping Deep mode; tally only in narration/summary; leaving C14 out | User: "Accept all defaults" |
| 2026-12-04 | Amendment 1 sign-off | Amended 1a, 1b and 1c approved together | Re-approving gate by gate | User: "Yes, all approved" |
| 2026-12-04 | Amendment 1 (preview) | Preview's extra "Thermal card" removed; Tier 4 = standard Mission HUD only | Custom thermal card | Spec says standard Mission HUD; the card was an unspecified exclusion rect |

---

# Part A — Concept & Science (Stage 1a)

## 1. Hook & Logline
- **Scientific hook (1–2 sentences):** A ~600 kg reptile crosses an ocean to feed on animals that are mostly water — so off Nova Scotia it may swallow around **200 jellyfish a day** (C5). It pulls this off in cold water by staying up to `18°C` warmer than the sea (C2), recycling heat at its flipper bases (C3), and gripping every slippery jelly with a throat lined with backward-pointing spikes (C6).
- **Logline:** *"The Jelly Paradox: a warm-running reptile that swims thousands of kilometres to eat food that is mostly water — two hundred bites at a time."*
- **Location & depth band:** Atlas pin off Nova Scotia, Canada (`~43.5°N, 64.5°W`), continental shelf `< 200 m`.
  - **Normal (`typical`):** Nova Scotia shelf, `~10–100 m` (shelf foraging dives usually shallower than `~50 m`, C10), hunting lion's mane and moon jellies in daylight.
  - **Deep (`deep`):** Open Atlantic **on migration**, `600–1,200 m` (record `1,280 m`, C1) — a rare deep plunge, perhaps searching for jelly prey that sinks deep by day, such as glowing pyrosomes (C11, C12). Labelled on screen so it never reads as the Nova Scotia shelf.
  - **Sleep (`sleep`, shown as "Rest"):** Calm resting drift at `15–35 m` (C8, hedged).

## 2. Four-Phase Outline (Covering All 3 Hero Diver Modes)
Hero Divers use the 4-step stepper (`Surface — Descent — Hunt/Rest — Ascent`); the story titles below ride on top of it.

| Phase | Story title | What happens on screen | What the viewer learns | Signature visual |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **A Long Way for Lunch** | Leatherback surfaces off Nova Scotia, breathes, and pitches down with long figure-8 front-flipper strokes. A faint migration line on the Tier 2 label (`From tropical beaches ↗`). | It migrated thousands of km from tropical nesting beaches for one food: jellyfish (C9). | Huge wing-like front flippers clearly wider than the shell |
| **2** | **Warm Reptile, Cold Sea** | Descends through cool green-blue shelf water (Normal) or the indigo open ocean (Deep, `Open Atlantic • on migration`). **X-Ray:** warm core wash, crimson-out / cyan-back heat loops at the flipper bases, flexing shell, windpipe folding flat. Tier 2 `Core up to +18°C vs sea`. | Size, fat and swimming keep it warm (C2); flipper-base exchangers stop that heat leaking out of the flippers (C3); shell flexes and windpipe folds instead of being crushed (C4). | Heat loops at the shoulders + flat-folding windpipe |
| **3** | **The Spiky Throat** *(signature moment)* | **Normal:** closes on an orange lion's mane, gulps; **X-Ray close-up** shows the jelly gripped by backward spikes while a cyan jet of seawater squirts out the mouth. Tier 3 `Spiky throat locks it!`. Jelly tally ticks `1 of ~200`. **Deep:** the same gulp on a glowing pyrosome tube. **Rest:** slow drift, `Resting drift` badge. | Spikes grip, water leaves (C6); jellies are mostly water (C5). | X-Ray throat with prey held and water jet escaping |
| **4** | **Hundreds More to Go** | Ascends to breathe; stomach (X-Ray `#4ade80`) has barely filled. Tally pill `3 of ~200 today`; the turtle turns straight back toward the next jelly. | One jelly barely counts: scientists estimate ~200 a day here, and one summer of this can cover much of a year's energy (C5). | The almost-empty stomach next to the `of ~200` tally |

## 3. Differentiation
Closest existing / in-flight features (1–3): **Hero Diver: Sperm Whale**, **Episode 19: Scalloped Hammerhead**, **Episode 22: Humboldt Squid** (in flight).

| Dimension | This feature (Leatherback) | Sperm Whale (Hero Diver) | Ep 19 Hammerhead | Ep 22 Humboldt Squid |
| :--- | :--- | :--- | :--- | :--- |
| Core behavior / phenomenon | **Volume feeding on near-water prey** (the jelly paradox) + reptile staying warm in cold water | Deep breath-hold squid hunting with sonar | Cold deep dives on a held breath of warmth (gill clamping) | Daily vertical migration + low-oxygen refuge + whale escape |
| Habitat & depth band | Cold continental shelf `~10–100 m` (Normal); open-ocean `600–1,200 m` only on migration (Deep) | Open ocean, surface to `> 1,000 m` | Tropical seamount `0–800 m` | Gulf of California `0–~400 m` |
| X-Ray story (star organs) | **Spiky throat ratchet** + stomach that barely fills; flipper heat loops as support | Collapsing lungs, spermaceti, sonar | Sealed vs open gill banks, thermal toll | 3 hearts, copper blood, giant nerves, beak |
| Signature on-screen moment | X-Ray gulp: jelly gripped while water squirts out; tally `1 of ~200` | Deep squid hunt in the dark | Opening gills → ascent chill | Tentacle-strike replay; dawn escape from the whale |
| High-speed replay use | **N/A** (gulp is slow, seconds-long) | N/A | N/A (exempt) | Yes (tentacle strike) |

**Verdict:** Distinct. Thermal X-Ray overlaps the hammerhead, so heat is the **supporting** layer here; the star is the throat + tally, which no shipped diver has. Deep mode overlaps the sperm whale and Ep 22 (glowing deep prey) — kept as a short, clearly labelled migration side-trip rather than the headline.

## 4. Science Claims Table
Every factual claim that reaches the screen (narration, callouts, fact cards, on-screen numbers).

| # | Claim | Where used | Source (author, year, venue / URL) | Confidence (H/M/L) | Adversarial verdict (Holds / Weakened / Refuted) | Decision (Use / Hedge / Cut) | Approved wording |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| C1 | Deepest recorded leatherback dive `1,280 m` (deepest reptile dive), made **southwest of Cape Verde during migration**; dives `> 300 m` are rare (95 of 26,146 dives, `0.4 %`, in 13 tracked turtles), occur mostly in transit and stop on foraging grounds | `adapt_leatherback_deep` narration, Deep mode Tier 2, fact card | Doyle et al. (2008), *Endang. Species Res.* 4:23–31; Houghton et al. (2008), *J. Exp. Biol.* 211:2566–2575 | H | **Holds** (Amendment 1: dataset was 13 turtles, not Grenada only; no date on screen) | **Use** | "On migration it sometimes plunges far deeper. One leatherback reached 1,280 metres, a reptile record." |
| C2 | Core up to `~18°C` warmer than surrounding water (e.g. `25.5°C` in `7.5°C` water) from large size, insulating fat and muscle heat (gigantothermy) | `adapt_leatherback_warmth` narration, X-Ray core wash, Tier 2 `Core up to +18°C vs sea` | Frair, Ackman & Mrosovsky (1972), *Science* 177:791; Paladino et al. (1990), *Nature* 344:858 | H | Holds (1a); Amendment 1: one 417 kg turtle measured after capture, place unconfirmed, so never name a place | **Use** | "A giant body, thick fat and nonstop swimming keep its core up to eighteen degrees warmer than the sea." |
| C3 | Countercurrent blood-vessel bundles at the flipper bases pass heat from outgoing to returning blood, so less heat is lost through the flippers | X-Ray heat loops + pill, fact card | Greer, Lazell & Wright (1973), *Science* 182:181 | M–H | Weakened (1a) | **Hedge** | Fact card: "Blood-vessel bundles in the flipper bases hand heat back to the body instead of losing it." Pill: `Flipper Heat Exchanger` |
| C4 | Flexible leathery carapace (small dermal bones, 7 ridges, no rigid scutes); cartilaginous trachea flattens under pressure | `adapt_leatherback_shell` narration, X-Ray shell + trachea | Davenport et al. (2009), *J. Exp. Biol.* 212:2753; Davenport et al. (2012), *J. Exp. Biol.* 215:3064 | H | Weakened (1a; airway vs lung split) | **Hedge** | "Its leathery shell has no rigid plates, so it flexes under pressure, and its windpipe folds flat instead of being crushed." |
| C5 | Jellyfish are mostly water; off Nova Scotia, video-based estimates put daytime intake at `~228 ± 112` jellyfish (`~209 kg`) per day (daytime only, 14 h; individuals ~50 to ~500); one summer there may cover `~59 %` of a non-breeding turtle's yearly energy | `return_leatherback` narration, Tier 2 tally `n of ~200`, closing fact card | Wallace, Zolkewitz & James (2018), *Sci. Rep.* 8:11017 ([link](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6054646/)); Heaslip et al. (2012), *PLoS ONE* 7:e33259 | M (wide spread) | **Holds** (Amendment 1: Wallace, Zolkewitz & James 2018 confirmed; Heaslip 2012 is higher, ~261/day, so never mix the two studies' numbers; `95 %` water has no source here, so it is cut) | **Hedge** | "Scientists estimate a leatherback here may eat around two hundred in a day." Tally text `~200`; fact card "One summer here may power most of its year." |
| C6 | Esophagus lined with backward-pointing keratinized papillae that grip prey while water is expelled; thick keratinized, mucus-coated lining helps against stings | `hunt_leatherback_pelagic` narration, X-Ray throat + pill, Tier 3 badge | Davenport & Balazs (1991); Eckert et al. (2012), NOAA/WIDECAST synopsis | H (grip) / M (stings) | Weakened (1a) | **Hedge** | "Backward-pointing spikes line its throat. They grip the slippery jelly while the seawater squirts back out." |
| C7 | Heart rate `~25 bpm` at the surface, `~17 bpm` on routine dives — **measured in 6 nesting females at Playa Grande, Costa Rica (warm water)**; no data for cold-water foragers | Fact card only; HUD heart rate shows a trend word, not bpm | Southwood et al. (1999), *J. Exp. Biol.* 202:1115 | H (as measured) / L (cold-water foraging) | **Holds, narrow scope** (Amendment 1: never live HUD bpm in the Nova Scotia scene) | **Hedge** | Fact card: "Near tropical nesting beaches, its heart slows from about 25 to 17 beats a minute on dives." No bpm in narration, pills or HUD |
| C8 | Open-ocean leatherbacks swim almost continuously; resting is modelled as calm shallow drift near neutral buoyancy (not sleep) | `sleep_leatherback` narration, `Resting drift` badge | Hays et al. (2004); James et al. (2005), *Proc. R. Soc. B* 272:1547 | M | Weakened (1a) | **Hedge** | "Leatherbacks rarely stop swimming for long. When they do rest, scientists think they drift quietly in shallow water." |
| C9 | Leatherbacks migrate thousands of km from tropical nesting beaches to forage off Nova Scotia; lion's mane is the main prey (83–100 % of prey seen on video), moon jellies also eaten | `launch_leatherback` narration, Atlas pin, prey targets | James et al. (2005), *Proc. R. Soc. B* 272:1547; Heaslip et al. (2012), *PLoS ONE* 7:e33259 | H | Holds (1a) | **Use** | "It swam here from tropical beaches thousands of kilometres away, all for one food: jellyfish." |
| C10 | On the Nova Scotia shelf (`< 200 m`), foraging dives are shallow (usually shallower than `~50 m`; means `~24–36 m` across studies); turtles forage through daylight hours | Normal-mode depth band, Tier 2 `Nova Scotia shelf` | "High-resolution diving data collected from foraging area reveal that leatherback turtles dive faster to forage longer" (Migneault, Bennison, Doyle & James (2023), *Ecosphere* 14:e4576); Wallace, Zolkewitz & James (2015), *Front. Ecol. Evol.* 3:15 (mean `36.3 m`) | M | **Holds** (Amendment 1: mean depends on study, so say "usually shallower than ~50 m") | **Use** (no on-screen number) | No narration; sets Normal band `~10–100 m` |
| C11 | Leatherbacks eat pyrosomes — glowing colonial tunicates that migrate up and down daily | Deep-mode prey visual + fact card | Davenport & Balazs (1991), "Fiery bodies — are pyrosomas an important component of the diet of leatherback turtles?", *Brit. Herpetol. Soc. Bull.* 37 (pages unconfirmed) | M | **Holds** (Amendment 1) | **Hedge** | Fact card: "Leatherbacks are known to eat pyrosomes, glowing tube-shaped colonies of tiny animals." |
| C12 | Why leatherbacks dive deep is uncertain; the leading idea is surveying for jelly prey that sinks deeper by day (predator escape not supported; cooling weak) | `adapt_leatherback_deep` narration ("perhaps") | Houghton et al. (2008), *J. Exp. Biol.* 211:2566 | L–M | **Weakened** (Amendment 1: the hypothesis says nothing about prey glowing) | **Hedge** | "…perhaps chasing jellies that sink deep by day." "Glowing" only on the pyrosome fact card (C11) |
| C13 | Leatherbacks forage by day and find jellies by sight (video shows targeted approaches in daylight) | HUD `Sense: 👁️ Sight` | Heaslip et al. (2012); Wallace et al. (2015) | M | **Holds** (Amendment 1: Wallace 2015 "supports visual prey detection"; night feeding not ruled out) | **Hedge** | HUD label `Sense: 👁️ Sight` (no "Jelly Sight") |
| C14 | A pink spot on the head sits over a thin skull patch above the pineal gland; scientists think it may help sense day length to time migrations | Hero fact card only (optional) | Davenport et al. (2014), *J. Exp. Mar. Biol. Ecol.* 461:1–6 (4 dead turtles) | L–M (hypothesis) | **Holds as hypothesis** (Amendment 1) | **Hedge** | "Scientists think a pink 'skylight' spot on its head may help it sense the seasons." |
| C15 | Summer Nova Scotia shelf water: a warm surface layer (`~30–40 m`) over a cold intermediate layer (`≤ ~4 °C`); tagged turtles experienced `~5–25 °C` (mean `~17 °C`) | HUD Water Temp | Wallace, Zolkewitz & James (2015), *Front. Ecol. Evol.* 3:15; DFO Scotian Shelf oceanography descriptions | M | **Weakened** (Amendment 1: no single depth-by-depth figure found) | **Hedge** | HUD water temp follows a smooth warm-layer → cold-layer profile within these ranges; no temperature number in narration or Tier 2 |

- **Rules:** `To verify` blocks sign-off · Low confidence = hedged narration only, never telemetry/HUD numbers · Myths only as explicit myth-busting.
- **Cut in Amendment 1:** `Nova Scotia • ~10–14°C` (unverified, wrong at depth), lungs `100% → ~12%` (HUD lung volume derives from pressure), "hundreds of" spikes, surface sun-basking warm-up, siphonophore / crown / helmet jelly prey, `95% Water Prey!` badge (replaced by the tally).
- **Adversarial check record:** 1a pass 2026-12-04 (C1–C9; see original wording in git `8501549`). **Amendment 1 re-check:** 2026-12-04, independent skeptical research subagent told to refute C1, C2, C5, C7, C10–C15. **Changed:** C1 dataset wording; C5 cut the unsourced `95 %`, one study per number; C7 bpm removed from the HUD (trend word only); C10 "usually shallower than ~50 m"; C12 narration no longer says prey glows; C15 sourced as a hedged profile; C2 never names a capture place.

## 5. Storyboard Thumbnails
- Signed-off 4-panel strip [`storyboard.svg`](./storyboard.svg) (2026-12-04). Captions refreshed for Amendment 1 (2026-12-04): P1 "A Long Way for Lunch", P2 "Warm Reptile, Cold Sea" (drop `~17 bpm`), P3 "The Spiky Throat (signature)", P4 "Hundreds More to Go" (drop "solar warm-up").
- Palette: North Atlantic shelf water `#1a7d93` → `#062442`; open-ocean deep `#020712`; leatherback slate `#1e293b`, pale speckles `#cbd5e1`, pink head spot `#f9a8d4`; lion's mane `#f97316` / `#fb7185`; moon jelly `#e0f2fe`; pyrosome glow `#7dd3fc` / `#38e8ff`; X-Ray heat loops `#ff3b5c` → `#38e8ff`; throat spikes `#ffd166`.

## 6. Open Questions
- [x] **Q1 — Atlas Pin Location:** Off Nova Scotia (`43.5°N, 64.5°W`). Amendment 1 keeps it for Normal/Rest; Deep mode carries its own `Open Atlantic • on migration` label.
- [x] **Q2 — Rest Mode Framing:** "Calm Pelagic Rest" (`15–35 m`); Amendment 1 drops `z z z` and animal chirps.
- [x] **Q3 (reopened) — Deep Mode Prey:** *Resolved 2026-12-04 (user: "Accept all defaults"): pyrosomes.* Amendment 1 proposes **glowing pyrosomes** (sourced) instead of siphonophores & crown/helmet jellies (unsourced). *Default: pyrosomes.*
- [x] **Q4 — Deep mode geography:** *Resolved 2026-12-04: labelled migration side-trip.* Keep Deep mode as a labelled migration side-trip (default), or drop Deep mode so every mode matches the Nova Scotia pin?
- [x] **Q5 — Jelly tally:** *Resolved 2026-12-04: Tier 2 pill on screen.* Show the `n of ~200 today` tally as a Tier 2 pill (default), or keep it to narration + summary modal only?
- [x] **Q6 — Pink "skylight" spot (C14):** *Resolved 2026-12-04: included, hedged, hero fact card only.* Include as an optional hero fact-card line (default: yes, hedged), or leave out?

---

# Part B — Storyboard Preview (Stage 1b)

## 7. Preview Notes
- [`preview.html`](./preview.html) — started from `plans/FUTURE_EPISODES/preview-base.html`; keys `1–4` phase, `V` mode (`normal` / `deep` / `rest`), `D` depth zone, `X` X-Ray, `Z` exclusion overlay, `M` mobile frame (`390×844`).
- **Amendment 1 changes:** Deep prey drawn as glowing **pyrosome tubes** (not bell jellies); larger, clearly visible near/far front flippers; Phase 1 hero lowered clear of the top-left side card; `Resting drift` badge replaces `z z z`; the unspecified "Thermal card" removed (standard Mission HUD only); phase/story titles, mode labels and pills updated; jelly tally pill (Q5).
- **Intentionally omits:** Production dive-loop state machine, physics/oxygen math, clickable target modals, Web Audio soundscape (Stage 2).

---

# Part C — Production Spec (Stage 1c, the Stage 2 contract)

## 8. X-Ray Plan
- **Skeleton (Layer 3):** Skull/jaw, segmented spine flexing with pitch, **7-ridge mosaic dermal carapace** (no rigid scutes), **cartilaginous trachea** that flattens with depth, lungs that shrink with pressure (Boyle's law from the live depth, no hand-picked %), fore/hind flipper bones.
- **Organs (Layer 4) with canonical colors:**
  - **Heart (`#ff3b5c` + glow)** wired into the aorta; beat visibly slows on dives (no bpm shown, C7).
  - **Countercurrent flipper-base bundles (`#ff3b5c` out / `#38e8ff` back)** at the front-flipper shoulders.
  - **Esophageal papillae ratchet (`#ffd166`)** — the star: highlights on every gulp; the swallowed prey sits held between the spikes while a cyan water jet leaves the mouth.
  - **Lungs & trachea (`#38e8ff`).**
  - **Stomach (`#4ade80`)** fills only a sliver per jelly (the paradox, made visible). **Brain (`#f472b6`)** behind the orbit.
- **Organ pills (5, `≤ 32` chars, shared `layoutXrayOrganPills()`):**
  1. `♥ Heart • slows on dives` (heart)
  2. `Flipper Heat Exchanger` (flipper-base bundles)
  3. `Spiky Throat Ratchet` (papillae)
  4. `Windpipe folds flat` (trachea)
  5. `Stomach • barely filling` (stomach, Phases 3–4) — replaces `7-Ridge Flexible Shell`, which moves to the shell milestone narration and the hero fact card
- **Thermal wash (Layer 2):** low-alpha (`rgba(255, 59, 92, 0.22)`, `α ≤ 0.28`) core wash, cooling toward flipper tips.

## 9. Callouts & Telemetry Plan
| Tier | Text (≤ 32 chars) | Phase / Mode | Anchor / placement | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1 — Organ pills | the 5 pills in §8 | All phases (X-Ray ON) | Shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`) | Upright `10.5px Nunito`, `≥ 22 px` anti-overlap |
| 2 — Environmental | `Nova Scotia shelf` · `Open Atlantic • on migration` · `Core up to +18°C vs sea` · `Jellies today: n of ~200` | Normal / Deep / Descent / Hunt–Ascent | World-space near the depth ruler; tally near the hero | Clamped clear of HUD insets; tally per Q5 (C5 hedge) |
| 3 — Story-beat badge | `Spiky throat locks it!` · `Windpipe folds flat` · `Resting drift` | Hunt / Descent / Rest (`< 4 s`) | Centered clear of HUD | `≤ 5` words |
| 4 — Telemetry | Standard Hero Diver **Mission HUD**: `Oxygen`, `Heart Rate` as a trend word (`steady` / `slowing`, C7), `Lung Volume` (from pressure), `Pressure`, `Water Temp` (C15 hedged profile), `Sense: 👁️ Sight` (C13), `Locomotion: Wing-Flight / Gliding / Resting` | All phases | Existing DOM Mission HUD + Depth Ruler | No extra card; `HudLayout` measures DOM rects |

- **Fact cards (clickable targets):** Leatherback (C9 + C2 + C14 optional) · Lion's mane jellyfish (C9, C5 "mostly water") · Moon jellyfish (C9) · Pyrosome (C11, Deep only). Closing card: C5 "one summer here may power most of its year".

## 10. On-Paper Narration Timing
Hero Diver cues are wired through `DIVER_SPECS['leatherback'].narration` (`ts/divers.ts`: `launchCue`, `sleepCue`, `returnCue`, `huntCue.{pelagic,benthic}`, depth-keyed `milestoneCues`). They fire on events and depth crossings, not chapters, so the gate is: **the time between one cue's trigger and the next must be ≥ clip + 3.0 s** at the planned kinematics. `Est. clip = words ÷ 1.3 words/s`.

| Cue id (trigger) | Narration text | Words | Est. clip (s) | Needed gap (s) | Kinematic constraint for Stage 2 | Claims |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `launch_leatherback` (surface, before dive) | "Off Nova Scotia, a leatherback surfaces for air. It swam here from tropical beaches thousands of kilometres away, all for one food: jellyfish." | 23 | 17.7 (WAV: 14.88 s) | 20.7 | Surface breathing (9 s) + fluking (4 s) + first descent to 10 m ≥ 17.88 s | C9 |
| `adapt_leatherback_warmth` (milestone 10 m) | "Most reptiles would be sluggish here. But a giant body, thick fat and nonstop swimming keep it up to eighteen degrees warmer than the sea." | 25 | 19.2 (WAV: 13.26 s) | 22.2 | 10 → 35 m takes 25.0 s (mean descent 1.0 m/s); sleep 10 → 24+ m at 0.75 m/s | C2 |
| `adapt_leatherback_shell` (milestone 35 m) | "Its leathery shell has no rigid plates, so it flexes under pressure, and its windpipe folds flat instead of being crushed." | 21 | 16.2 (WAV: 11.28 s) | 19.2 | First prey contact ≥ 19.2 s after crossing 35 m (35 → 400 m in Deep at 22 m/s) | C4 |
| `adapt_leatherback_deep` (milestone 400 m, Deep only) | "On migration it sometimes plunges far deeper. One leatherback reached 1,280 metres, a reptile record, perhaps chasing jellies that sink deep by day." | 23 | 17.7 (WAV: 15.17 s) | 20.7 | 400 m → first pyrosome contact ≥ 18.17 s | C1, C12 |
| `hunt_leatherback_pelagic` (first gulp) | "Got one! Backward-pointing spikes line its throat. They grip the slippery jelly while the seawater squirts back out." | 18 | 13.8 (WAV: 10.74 s) | 16.8 | 3-stop hunt holds ≥ 16.8 s before ascent cue fires | C6 |
| `return_leatherback` (ascent start) | "But jellyfish are mostly water, so one barely counts. Scientists estimate a leatherback here may eat around two hundred in a day." | 22 | 16.9 (WAV: 12.12 s) | 19.9 | Ascent to surface ≥ 15.12 s (Normal ~2.5 m/s, Deep 34 m/s) | C5 |
| `sleep_leatherback` (rest start) | "Leatherbacks rarely stop swimming for long. When they do rest, scientists think they drift quietly in shallow water." | 18 | 13.8 (WAV: 10.01 s) | 16.8 | Rest drift holds 20.0 s | C8 |

- `huntCue.benthic` reuses `hunt_leatherback_pelagic` (leatherbacks feed in mid-water; no benthic hunt).
- **Test coverage:** `tests/narration.test.ts` checks episode chapters only; Stage 2 adds a leatherback trajectory check in `tests/simulation.test.ts` (or `tests/trajectory.test.ts`) asserting each gap above with real WAV durations.
- **`EPISODE_STORY_CLOCKS` plan:** `N/A — Hero Diver` (uses `DIVER_SPECS['leatherback'].kinematics`).
- **High-speed replay plan:** `N/A — the gulp is a seconds-long swallow; no sub-0.5 s ballistic strike.`

## 11. Standards Compliance

### 11.1 Radiographic X-Ray — [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md)
How the design meets it: 5-layer glass stack (`1 - 0.74 * xa` skin fade, `rgba(138, 232, 255, 0.78)` rim, low-α core wash, skull/spine/dermal carapace/flattening trachea, `#ff3b5c` heart + flipper heat loops + `#ffd166` throat ratchet + `#4ade80` stomach), 5 pills via `layoutXrayOrganPills()`, 2× Inspect Zoom on the throat during the gulp.
- [x] Glass shell + cyan rim: skin fades (`1 - 0.74 * xa`) into translucent glass with `rgba(138, 232, 255, 0.78)` rim — no opaque FLIR skin.
- [x] Articulated skeleton: skull/jaw, segmented spine, ribs/dermal mosaic, limb bones present and moving with live kinematics.
- [x] Connected organs: iconic `#ff3b5c` heart + glow wired into a vessel/aorta; lungs/trachea present; species-unique organs (flipper heat exchanger, spiky esophageal papillae) highlighted.
- [x] Consistent color semantics: crimson → icy blue for cold/countercurrent return; thermal washes low-alpha (`≤ 0.28`) behind organs.
- [x] Biological completeness: no more than 50% of the body left blank in X-Ray.
- [x] Museum-diagram organ pills: `10.5px Nunito` dark-navy pills, colored `1px` border, dotted leaders, pinpoint dots, safe HUD margins, vertical anti-overlap.
- [x] Natural view unaffected: X-Ray off restores the exact natural creature; nothing drawn at `xrayAlpha <= 0.02`.
- [x] 2× Inspect Zoom: paused + X-Ray + hover (or the hero's fact card) eases the hero to `2×` around the inspected point (standard Hero Diver 2× zoom).

### 11.2 On-Canvas Callouts — [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
How the design meets it: Every message is in the §9 tier table; pills use the shared `layoutXrayOrganPills()` with bundled `Nunito`/`Outfit` and live-HUD DOM rect exclusions; no custom Tier 4 card (the preview's "Thermal card" is removed).
- [x] Every on-canvas message belongs to one of the 4 tiers (no ad-hoc prose banners).
- [x] Shared helpers used: `renderLabelPills()` / `drawXrayOrganPills()`.
- [x] Zero ad-hoc X-Ray banners or unboxed floating vitals; no Story Dock duplication; pills `≤ 32` chars.
- [x] Bundled fonts only (`Nunito` / `Outfit`).
- [x] Live-HUD clearance via the shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`): pill box in `[topInset + 8, H − bottomInset − 8]`, pushed ≥ 8 px out of side cards / FAB / Tier 4 rects, `≥ 22 px` anti-overlap, never drawn under HUD; Tier 2–3 also clear the live HUD; pills always upright.
- [x] Tier 4 rect helper: `N/A — uses standard Hero Diver DOM Mission HUD` (already measured by `HudLayout`).
- [x] Safe margins verified at `1280×800`, `768×1024` and `390×844`, in every phase.
- [x] Pill-layout invariants green in `tests/simulation.test.ts`.

### 11.3 Pacing & Continuity — [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md)
How the design meets it: §10 gives each cue's needed gap (clip + 3.0 s) and the kinematic constraint Stage 2 must satisfy; flipper strokes, jelly pulsing, pyrosome glow and marine snow run on `state.time`; phase transitions use continuous `simEngine.ts` interpolation.
- [x] Headroom: every phase/cue `≥ 3.0 s` over its WAV (`tests/trajectory.test.ts`).
- [x] Story clock: `N/A — Hero Diver` (uses `DIVER_SPECS['leatherback'].kinematics` + 4-step `seekDiverToStep`).
- [x] Fluid with and without voice: completes with `narratorBusy` false/true with zero stalls at `1×`.
- [x] Living motion driven by `state.time`, never solely by `ep.elapsed` (no frozen ocean on boundary holds).
- [x] $C^0$ continuity: zero position/depth/pitch/morph jumps at every phase seam (`tests/trajectory.test.ts`).

### 11.4 High-Speed Replay — [`high-speed-replay-spec.md`](../../../rules/standards/high-speed-replay-spec.md)
Applies? `N/A — the gulp is a seconds-long swallow; pelagic flight and thermoregulation are multi-minute; no sub-0.5 s ballistic strike.`
- [x] Single pure evaluator: `N/A`
- [x] Beat A: `N/A`
- [x] Beat B: `N/A`
- [x] Beat C: `N/A`
- [x] Beat D: `N/A`

### 11.5 Platform & UX — [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md)
How the design meets it: Registered in `DiverSpecies` (`'leatherback'`), `DIVER_ORDER`, `DIVER_SPECS` (`ts/divers.ts`) with all 3 modes; 4-step stepper (`Surface — Descent — Hunt/Rest — Ascent`); standalone Atlas pin off Nova Scotia (`43.5°N, 64.5°W`, no cluster); Gemini context + 3 starter chips ("Why eat food that's mostly water?", "How does a reptile stay warm here?", "What do the throat spikes do?"); clickable prey `lions_mane_jelly`, `moon_jelly`, `pyrosome`; summary modal `sumPrey` shows the jelly tally.
- [x] Progress rail with 3 phase ticks; 4-step phase stepper with click and `1`–`4` phase jumping.
- [x] Completes once (`experience_complete` on the edge only); triple chime after `2.0 s` quiet; summary modal shown.
- [x] Atlas pin: `GeoLocation` (`name: 'Off Nova Scotia'`, `region: 'Northwest Atlantic'`, `lat: 43.5`, `lon: -64.5`, `targetZoom: 2.6`, `whyHere`) registered in `DIVER_SPECS['leatherback']` & `ts/atlasMap.ts` (standalone pin, no new cluster), with test parity.
- [x] Story Dock beats + Story Archive → Gemini Dive Story Log.
- [x] Gemini: registered in `VALID_DIVER_SPECIES`, diver-aware system instruction, 3 starter chips for Leatherback and each prey species.
- [x] Controls parity: `Space`, `R`, `X`, `1`–`4`, `1× / 1.5× / 2×`, `E`, live Mission HUD telemetry.
- [x] Summary modal: `sumPrey`, depth range, `sumSpotted`.
- [x] 12 spotlights: `N/A — Hero Diver` (uses Hero Diver descent milestones + discovery popups).
- [x] Clickable targets with fact cards, mini-portraits, and "Ask Gemini…" (Hero Bio Card + Lion's Mane Jellyfish, Moon Jellyfish, Pyrosome).

### 11.6 Dimensional Rendering — [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md)
How the design meets it: Tier A leatherback (countershaded ridged carapace, rim highlight, large near/far front flippers wider than the shell, eye specular, pink head spot, translucent flipper edges; viewport-aware centerpiece zoom `1.55×` desktop / `1.15×` mobile `< 640 px`); Tier B lion's mane / moon jellies (shaded bells, back/front tentacle layers) and pyrosomes (glowing tubes, self-lit); Tier C hazed distant jellies and marine snow; shelf water (sunlit/green-blue) with shafts near the surface, open-ocean deep with bioluminescence only.
- [x] Tier map: Leatherback (Tier A Hero), Lion's Mane / Moon / Pyrosome prey (Tier B Supporting), distant jellies & plankton motes (Tier C Background).
- [x] Tier A hero: form shading (countershading), highlight/rim light, 7-ridge markings, near/far flippers, eye specular, translucent edges.
- [x] Tier B supporting actors: body shading plus back/front tentacle layering; clearly readable against twilight/abyssal water.
- [x] Tier C background: depth haze (smaller, lower contrast, fading toward water color).
- [x] Scene depth: water depth gradient, light shafts in sunlit scenes, waterline reflection band where the surface shows; twilight/abyssal use ambient/bioluminescent light, not fake sun.
- [x] Readability: every silhouette clear against the water at `1280×800` and `390×844`.
- [x] One consistent light source for all highlights and shafts.
- [x] X-Ray compatible: shading fades with the skin (`1 - 0.74 * xa`); X-Ray off restores the exact natural view.
- [x] Performance: crowds (`> ~20`) use cached sprites or shared gradients.
- [x] Hero framing & viewport-aware zoom: centerpiece zoom `1.55×` on desktop (`≥ 640 px`) and `1.15×` on mobile (`< 640 px`), preserving prey proportions and `2×` X-Ray inspect fit.

### 11.7 Episode Soundscape — [`episode-soundscape-spec.md`](../../../rules/standards/episode-soundscape-spec.md)
How the design meets it: Hero Diver `OceanAudio.setSoundscape` (`surface_waves` → `open_pelagic` on the shelf; gliding to `twilight` / `abyssal` in Deep); owned cues `leatherback_flipper_stroke` (slow water whoosh), `leatherback_gulp` (swallow + water squirt), `leatherback_surface_splash` (neutral water splash on surfacing; no breath or vocal sound, so no claims row needed). **No animal chirps**: rest mode uses neutral water ambience only.
- [x] `EPISODE_SOUNDSCAPE` / Hero Diver soundscape entry with depth-gliding habitat bed.
- [x] Gap test green (`≤ 6.0 s` sunlit / `≤ 8.0 s` twilight & abyssal).
- [x] Cues keep running through boundary holds; quiet from `COMPLETE` to chime + 3 s, then half density.
- [x] Ownership test green (no borrowed species sounds).
- [x] Animal-call / ambient sounds backed by Science Claims Table rows or neutral water/ocean ambience.
- [x] Mix budget respected (incidental peak `≤ 0.06`, bed `≤ 0.07`, 4-voice cap).

## 12. Planned Stage 2 File Mapping (Not Touched in Stage 1)
- `ts/types.ts`: `'leatherback'` in `DiverSpecies`, `'north_atlantic'` in `DiverSpec.region`, prey ids `'lions_mane_jelly'`, `'moon_jelly'`, `'pyrosome'`.
- `ts/divers.ts`: `DIVER_ORDER` + `DIVER_SPECS['leatherback']` (modes: `normal` `~10–100 m`, `deep` `600–1,200 m`, `sleep` `15–35 m`; `narration` per §10 with `milestoneCues: { 10, 35, 400 }`; kinematics meeting §10's gaps; Nova Scotia `GeoLocation`).
- `ts/data.ts` & `ts/render/creatures.ts`: lion's mane, moon jelly, pyrosome prey + rendering.
- `ts/render/divers.ts`: Tier A leatherback, figure-8 flipper kinematics, 5-layer X-Ray (throat ratchet with held prey + water jet, stomach fill).
- `ts/audio.ts` / `ts/soundscape.ts`, `ts/narrator.ts`, `ts/chatContext.ts`, `ts/content.ts`, `REQUIREMENTS.md`: soundscape, 7 narration WAVs, Gemini context & chips, Field Guide & Atlas parity.
- `tests/simulation.test.ts` / `tests/trajectory.test.ts`: C⁰ continuity, pill clearance, 3-mode trajectories, §10 cue-gap checks.

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)
- **Typecheck / Build / Tests:** `npm run typecheck && npm run build && npm test` — **281/281 tests passing across 43 suites** (2026-12-04).
- **Review Gate:** Completed `/grill-this 20261204` and live browser `/audit-me` across `1280×800` and `390×844` (Normal, Deep, Sleep, Atlas); all Must-Fix findings resolved and re-verified.

| Review skill | Commit reviewed | Verdict | Deferred items |
| :--- | :--- | :--- | :--- |
| `/grill-this` | `41a8304` (fixes applied in follow-up commit) | **Approved (Must-Fix resolved)** | None — all 3 Must-Fix (Tier 2 tally pill clearance vs Tier 1 & HUD obstacles, X-Ray flipper bones + iconic heart + glass hull fill, `leatherback_flipper_stroke` emission) and 3 Nice-to-Have items resolved |
| `/audit-me` | `41a8304` + post-fix rebuild at `http://localhost:8123` | **Approved (0 console errors)** | Minor cosmetic note: Atlas landing-page `Leatherback` label sits close to `Gulf & Florida` / `Narwhal` markers (`43.5°N, 64.5°W`); transient `Muscle Myoglobin O₂ Bank` spotlight badge can briefly touch X-Ray pills during active spotlight |
