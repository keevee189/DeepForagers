# Fix Spec: Wrong-animal and wrong-place text (`known-text-leaks`)

> Copied from [`FIX_TEMPLATE.md`](../FIX_TEMPLATE.md). Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/known-text-leaks/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/known-text-leaks/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-07 | "Fix spec approved" (after all 7 groups were walked through one at a time, §2). |
| Implemented | Done | 2026-12-07 | Commit (`fix(known-text-leaks): implemented`): b2d340d |
| Archived | Pending | | |

- **Branch:** `20261207-known-text-leaks`, cut from day branch `20261207` (4d03a21).
- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`episode-platform-and-ux-spec.md`](../../rules/standards/episode-platform-and-ux-spec.md) (Gemini context, HUD), [`canvas-callouts-spec.md`](../../rules/standards/canvas-callouts-spec.md) (spotlight badges). Guard: [`tests/runtime-text.test.ts`](../../tests/runtime-text.test.ts) with [`tests/fixtures/text-guard.ts`](../../tests/fixtures/text-guard.ts).

## Decision Log
| Date | Group | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-07 | 1 | Rule 5 becomes "…warmly steer curiosity back to the animal or phenomenon on screen." (Vijay: "Ok!") | Keep "polar ocean creature"; "phenomenon" alone (Vijay's first idea); insert the subject's name | Most heroes are animals, so "phenomenon" alone would steer Gemini away from the creature; the name would repeat the `- Name:` line |
| 2026-12-07 | 2 | Badge becomes `Dark Flank Flash • Before Attack`; guard gains a claim-ID rule (`(C<number>)` fails for every experience) (Vijay: "Ok") | `Dark Flank Flash` alone; fix the badge without a guard rule | Matches the other sailfish badges and the C4 Hedge wording; the rule stops claim IDs coming back |
| 2026-12-07 | 3 | Hero scene card uses each diver's `surfaceZoneName` at 0–5 m; ascent line "climbing back toward the surface for fresh air", tuna gets `ascentText` "climbing back up into warmer surface water" (Vijay: "Yes") | Keep `OCEAN_ZONES[0].name`; a new neutral zone name; one ascent line for all | Agrees with the HUD; no air wording for a fish |
| 2026-12-07 | 4 | A: per-diver stroke word (Fluke / Flipper / Tail + limb wording). B: cut "to stay hidden" for every hero; replace fixed `-50% O₂` / "cut oxygen burn in half" / "~50% O₂ savings" with Passive Glide / "to save oxygen" (Vijay: "Good with A and B") | A only, with B as a separate fix | Same strings; B's claims are unsourced or too precise (Williams et al. 2000: 9.2–59.6 %) |
| 2026-12-07 | 5 | Leatherback gets its own foraging branch: sense cell `Sight`, no `emitSonar`, no spermaceti cooling; test guards it (Vijay: "Ok") | Only change the label | The fall-through also drew sonar rings and ran sperm whale state |
| 2026-12-07 | 6 | Option 1: new Arctic prey `armhook_squid` "Armhook Squid" (*Gonatus fabricii*) replaces the octopus in the narwhal's set; octopus stays for the Antarctic seals (Vijay: "Option 1.") | Option 2, drop the octopus only | Real top winter prey (Laidre & Heide-Jørgensen 2005); squid renderer already shared |
| 2026-12-07 | 7 | Neutral temperature tooltip; field guide "Prey" / "Neighbors" and neutral subtitle; "Welcome to the Deep" placeholder; guard reads `index.html` with an allow-list (Vijay: "Fix spec approved") | Per-experience tooltip text | No new claims; the number beside it is already per-hero |

## 1. Problem & Root Cause
The runtime text guard ([`plans/fixed/runtime-text-guard`](../../fixed/runtime-text-guard/)) found **71 lines** that already ship with another animal's or another place's words. They are listed in `KNOWN_LEAKS` so the guard could start green. Almost all come from shared code that was first written for the polar divers (sperm whale, elephant seal) and was later reused for every hero and episode without being made species-aware. Two more leaks sit outside the guard: a static `index.html` tooltip (the guard does not read `index.html`) and a claim ID shown on a sailfish spotlight badge (the guard has no claim-ID rule).

Every fixed line deletes its `KNOWN_LEAKS` entry in the same change; the test fails if an entry outlives its text, so the list only shrinks.

## 2. Groups, Proposed Order & Fixes
Order: widest reach and simplest fix first, then the ones that need a science or design choice.

| # | Group | Lines | Where | Status |
| :--- | :--- | ---: | :--- | :--- |
| 1 | Gemini rule 5 says "polar ocean creature" | 21 | `ts/chatContext.ts:196` | Decided |
| 2 | Sailfish badge "Dark Flank Flash (C4)" shows a claim ID | 1 (not listed) | `ts/simEngine.ts:1875` | Decided |
| 3 | Gemini scene card: "Antarctic Surface" zone and "polar surface for fresh air" | 22 | `ts/ui/sceneText.ts:94–117`, `ts/content.ts:29` | Decided |
| 4 | "Fluke" wording for seals, penguin, turtle and tuna | 22 | `ts/ui/hudText.ts:155–181`, `ts/chatContext.ts:274–275`, penguin/seal spotlight + story text | Decided |
| 5 | Leatherback HUD sonar shows sperm whale click rate and kHz | 1 | `ts/simEngine.ts:4294–4340` foraging chain | Decided |
| 6 | Narwhal prey list includes the "Antarctic Deep-Sea Octopus" | 5 | narwhal prey list; prey `deep_octopus` in `ts/content.ts:507` | Decided |
| 7 | Static `index.html` text: temperature tooltip, field guide, welcome placeholder | 5 (not listed) | `index.html` | Decided |

### Group 1 — Gemini rule 5 (21 lines)
- **Today:** every Gemini prompt carries rule 5: *"…if asked something off-topic, warmly steer curiosity back to the **polar** ocean creature or phenomenon on screen."* It ships for all 18 non-polar episodes and for the beaked whale, bluefin tuna and leatherback. The prompt is not shown on screen, but it tells Gemini the animal is polar, so answers can drift (e.g. calling a coral reef or a Galápagos iguana "polar").
- **Decided (2026-12-07):** *"5. Never invent fake biology or marine physics; if asked something off-topic, warmly steer curiosity back to the animal or phenomenon on screen."* The prompt already names the subject and its habitat two lines below (`- Name:` and `- Habitat / Zone:`), so no place word is needed in the rule.
- **Removes:** all 21 `| Polar | gemini.prompt: #. Never invent…` entries.
- **Files:** `ts/chatContext.ts`, `tests/fixtures/text-guard.ts`.

### Group 2 — Sailfish claim-ID badge
- **Today:** spotlight badge text `Dark Flank Flash (C4)`; `(C4)` is the Science Claims row ID, which must never reach the screen (AGENTS.md Copy Review rule).
- **Already known:** the sailfish post-implementation review deferred it as item S2 in [`episode-20-sailfish/nice-to-have-fixes.md`](../../IMPLEMENTED_EPISODES/episode-20-sailfish/nice-to-have-fixes.md), suggesting `Dark Flank Flash • Before Attack`. It is the only `(C#)` string in `ts/` or `index.html` today.
- **Decided (2026-12-07):** badge `Dark Flank Flash • Before Attack` (matches the `•` style of the other sailfish badges and the C4 Hedge wording: "flash darker… just before they attack"). Add a claim-ID rule to the guard (any `(C<number>)` in on-screen text fails for every experience) so it cannot come back.
- **Files:** `ts/simEngine.ts`, `tests/runtime-text.test.ts` / `tests/fixtures/text-guard.ts`.

### Group 3 — Gemini scene card zone name and ascent line (22 lines)
- **Scope:** hero divers only. Episodes already use their own place name (`ts/ui/sceneText.ts:70–88`).
- **Today:** `buildLiveSceneData` (`ts/ui/sceneText.ts:94–117`) names the 0–5 m zone with `OCEAN_ZONES[0].name` = "Antarctic Surface" for every hero, so the narwhal (Arctic), leatherback, beaked whale and tuna all get "gliding through the Antarctic Surface at 2 m". On ascent every hero gets "climbing back toward the polar surface for fresh air", including the bluefin tuna, a fish that breathes with gills.
- **Decided (2026-12-07):**
  1. At 0–5 m, use the diver's own `surfaceZoneName`, the same name the HUD already shows (`ts/ui/hudText.ts:65–70`): narwhal "Arctic Ice Lead", leatherback "Nova Scotia Shelf", beaked whale "Cape Hatteras Slope", tuna "Kuroshio Front", sperm whale and elephant seal "Polar Surface", Weddell seal "Fast-Ice Breathing Hole", penguin "Antarctic Fast-Ice Shelf". The Gemini card then agrees with the HUD.
  2. Ascent line, air-breathers: "climbing back toward the surface for fresh air" (drop "polar").
  3. Ascent line, bluefin tuna: "climbing back up into warmer surface water" — a new optional `ascentText` on `DiverSpec` (`ts/divers.ts`), so the fish needs no air wording. The line says only where the fish goes, not why: surface water above the thermocline is warmer, and tagged tunas do return to it between dives (e.g. Kitagawa et al. 2022, juvenile Pacific bluefin, [Front. Physiol.](https://www.frontiersin.org/articles/10.3389/fphys.2022.968468/full); skipjack rewarming study 2025, [Front. Physiol.](https://www.frontiersin.org/articles/10.3389/fphys.2025.1462940/full)). No rewarming-speed claim is made.
- **Removes:** all 14 `Antarctic Surface` and 8 `polar surface for fresh air` entries.
- **Files:** `ts/ui/sceneText.ts`, `ts/divers.ts`, `tests/fixtures/text-guard.ts`.

### Group 4 — "Fluke" wording (22 lines)
- **Today:** only whales and dolphins have flukes, but these lines say "flukes" for the elephant seal, Weddell seal, penguin, leatherback and tuna:
  - Glide tooltip (`ts/ui/hudText.ts:143–182`): titles `Active Swimming • #% Fluke Effort`, `Sleep Mode • 0% Fluke Effort`, `Negative Buoyancy • #% Fluke Effort • -50% O₂`; body "the diver actively strokes flukes or flippers against buoyancy and gravity."
  - Gemini locomotion line for gliding seals (`ts/chatContext.ts:272–276`).
  - Bioluminescent-wake spotlight + Story Dock beat (`ts/simEngine.ts:6541–6544`, seals and penguin): "Below 180 m, beating flukes stir bioluminescent plankton into a glowing cyan wake—which is why deep divers switch to silent Glide Mode to stay hidden!"
- **Decided A (2026-12-07, the leak):** a per-diver stroke word on `DiverSpec` (`ts/divers.ts`), e.g. `stroke: { effort: 'Fluke' | 'Flipper' | 'Tail', limbs: string }`:

  | Diver | Effort word | Body wording |
  | :--- | :--- | :--- |
  | Sperm whale, narwhal, beaked whale | Fluke | "strokes its flukes" (unchanged meaning) |
  | Elephant seal, Weddell seal | Flipper | "sweeps its hind flippers" |
  | Emperor penguin | Flipper | "beats its flippers" |
  | Leatherback | Flipper | "beats its front flippers" |
  | Bluefin tuna | Tail | "sweeps its tail" (only the Active title leaks; its rest and wake text are already tuna-specific) |

  Wake beat: "Below 180 m, beating {limbs} stir bioluminescent plankton into a glowing cyan wake!"
- **Decided B (2026-12-07, science, same strings):**
  1. Cut "—which is why deep divers switch to silent Glide Mode to stay hidden!" for everyone (the sperm whale too). Gliding is documented as an energy saver (Williams et al. 2000, *Science* 288:133, [Cascadia Research](https://cascadiaresearch.org/publications/sink-or-swim-strategies-cost-efficient-diving-marine-mammals/)); hiding from predators by not lighting plankton has no source.
  2. Replace the hard `-50% O₂` / "cut oxygen burn in half" / "~50% O₂ savings" telemetry. Williams et al. 2000 measured **9.2–59.6 %** lower dive energy cost in Weddell seals, varying with dive depth, so one fixed 50 % is too precise. Title becomes `Negative Buoyancy • #% Flipper Effort • Passive Glide` (as the beaked whale already reads); body ends "…coasting motionless to save oxygen."; Gemini line becomes "…• saves oxygen: gliding cut Weddell seals' dive energy cost by roughly 10–60%, depending on dive depth". Beaked whale already bans `-50% O₂`.
- **Narration check:** the wake beat is Story Dock text, not a narration clip; confirm in Stage 2 that no WAV reads it.
- **Implementation note:** the same `-50% O₂` figure also sat in the glide spotlight (`ts/simEngine.ts` `glide_mode_engaged`: badge `Passive Glide • -50% O₂`, title "Negative-Buoyancy Freefall Saves ~50% O₂!"). Under decision B it now reads `Passive Glide • Freefall` / "Negative-Buoyancy Freefall Saves Oxygen!" for every hero. Body wording uses one verb for all: "the diver actively beats its {limbs}".
- **Removes:** all 22 `| Flukes |` entries.
- **Files:** `ts/divers.ts`, `ts/ui/hudText.ts`, `ts/chatContext.ts`, `ts/simEngine.ts`, `ts/data.ts` (doc comment), `tests/fixtures/text-guard.ts`.

### Group 5 — Leatherback sonar (1 line, plus visuals)
- **Today:** while the leatherback is **foraging between hunts**, the HUD sense cell reads `#/s • # kHz` (sperm whale clicks). Root cause: the foraging step's per-diver chain (`ts/simEngine.ts:4294–4340`) has branches for the narwhal, Weddell seal, penguin, elephant seal, tuna and beaked whale but **none for the leatherback**, so it falls into the sperm whale's `else`. That branch also runs `emitSonar` (sonar rings from the turtle's head, and their click events) and cools the sperm whale's spermaceti organ. Descent (`:4025`) and hunting (`:4688`) already handle the leatherback and show `Sight`.
- **Decided (2026-12-07):** add a leatherback branch to the foraging chain: sense cell `Sight` (the label it already shows on descent and in the hunt), no `emitSonar`, no spermaceti cooling. No new claim: the sense label stays as shipped.
- **Implementation note:** the earlier search-wiggle step (`ts/simEngine.ts` foraging chain before `updateRepositioning`) had the same gap and showed `Foraging Scan 📡` with sonar rings; it now shows `Sight` too. `tests/trajectory.test.ts` runs 6 leatherback dives (typical + deep, 3 seeds) and fails on any click/kHz/sonar label, sonar ring or click sound; it fails on the old code (`1.7/s • 10 kHz` while repositioning).
- **Removes:** the `| Click sonar |` entry.
- **Files:** `ts/simEngine.ts`, `tests/fixtures/text-guard.ts`; add a test that the leatherback's foraging step never sets a kHz label or sonar wave.

### Group 6 — Narwhal prey (5 lines)
- **Today:** the narwhal's prey set (`ts/data.ts:685`) is Greenland halibut, Arctic cod, Glacial Glass Squid and `deep_octopus` "Antarctic Deep-Sea Octopus", whose fact text speaks of the "sponge-covered Antarctic seabed" and has no `narwhalInteraction` (so it falls back to a sperm whale line). The name reaches the Gemini card, the Story Dock hunt beats and the surfacing summary.
- **Science:** narwhal stomach studies find a narrow diet: Arctic cod and polar cod and *Gonatus* squid in summer, and in late fall/winter Greenland halibut (51 % of stomachs) and the armhook squid *Gonatus fabricii* (73 %); no octopus is reported (Laidre & Heide-Jørgensen 2005, *Mar Ecol Prog Ser* 296:265, [PDF](https://faculty.washington.edu/klaidre/docs/LaidreandHJ_2005b.pdf)).
- **Decided (2026-12-07, option 1):** replace the octopus with a new Arctic prey `armhook_squid`, "Armhook Squid" (*Gonatus fabricii*), the narwhal's most common winter prey. It reuses the shared squid renderer (`ts/render/creatures.ts:98–104`, one id added), lists 450–980 m (the depths narwhal trips hunt it; *G. fabricii* spans that band), and gets its own description, `huntFact` and `narwhalInteraction` written in Stage 2 from the source above. The octopus stays for the Weddell seal and elephant seal (Antarctic, correct).
- **Removes:** all 5 `Deep-Sea Octopus` entries.
- **Files:** `ts/content.ts`, `ts/data.ts`, `ts/render/creatures.ts`, `tests/fixtures/text-guard.ts`.

### Group 7 — Static `index.html` text (not in the guard)
- **Today:** `index.html` is shared by every hero and episode, and the guard never reads it. Text that ships for everyone and is **not** rewritten at runtime:
  - `:322` temperature tooltip: "Polar Temperature Inversion: icy surface water (-1.3°C) sits above slightly warmer deep currents (+1.1°C) below 500m!" (the leatherback, tuna, coral reef and every other non-polar experience show it).
  - `:713` field guide subtitle: "Discover deep-sea prey, polar ocean neighbors, and extreme diving adaptations across both poles."
  - `:731–732` field guide tabs: "Polar Prey", "Polar Neighbors" (they now list jellies, Kuroshio and Hatteras prey too).
  - `:458–460` Story Dock placeholder: "Welcome to the Icy Polar Ocean" / "Choose a polar deep-diving champion… and plunge beneath the sea ice." (Stage 2 confirms when it is visible before the first beat replaces it.)
- **Left alone:** placeholders the app overwrites before they are seen (`brand-subtitle`, `zone-name`, `glide-tooltip-title`, `globe-place`, `globe-tooltip-title`), and the landing hero copy (`:497`, "From sunlit polar ice shelves to pitch-black abyssal trenches…"), which names the range of the whole app and is true.
- **Decided (2026-12-07):**
  1. Temperature tooltip: "Water temperature at the diver's current depth." (neutral, no new claim; the number beside it is already per-hero via `computeWaterTemp`).
  2. Field guide: subtitle "Discover deep-sea prey, ocean neighbors, and extreme diving adaptations."; tabs "Prey" and "Neighbors".
  3. Story Dock placeholder: "Welcome to the Deep" / "Choose a deep-diving champion and plunge beneath the waves."
  4. Guard: `tests/runtime-text.test.ts` reads `index.html`'s visible text and `title` attributes and fails on any identity token or claim ID, except `INDEX_HTML_ALLOWED` (`tests/fixtures/text-guard.ts`): the runtime-overwritten ids above plus three more the guard found (`globe-tooltip-region`, `globe-tooltip-why`, `label-lungs-text`, all rewritten per hero in `ts/app.ts` / `ts/ui/controllers.ts`) and the landing hero copy.
- **Browser note:** the Story Dock placeholder is replaced by the hero's opening beat as soon as a dive starts.
- **Files:** `index.html`, `tests/runtime-text.test.ts`, `tests/fixtures/text-guard.ts`.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
N/A — text-only changes; no routing, state or history changes.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** Text-only changes to the badge, HUD, Gemini prompt, Story Dock wake beat and `index.html`, plus a leatherback foraging branch that only stops sonar output. No narration WAV, story clock, motion, layout or X-Ray change; the wake beat is Story Dock text with no narration clip (no WAV reads "beating flukes"). Narration and continuity suites pass unchanged.
- [x] **Factual claims & telemetry:** Every new claim cites its source in §2: Laidre & Heide-Jørgensen 2005 (Armhook Squid, Group 6), Williams et al. 2000 (glide savings, Group 4), Kitagawa et al. 2022 and the 2025 skipjack study (tuna ascent wording, Group 3). The hard `-50% O₂` numbers are gone.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | Pass | 2026-12-07 | 371/371. `KNOWN_LEAKS` is empty (all 71 gone); catalog rewritten and read; new tests: claim-ID guard, `index.html` guard, leatherback no-sonar, narwhal prey set |
| `npm run text-review` on affected experiences | Pass | 2026-12-07 | Read for narwhal, leatherback, bluefin tuna, elephant seal, sailfish: no wrong-animal or wrong-place line left; Armhook Squid reaches narwhal trips (262 stops in 398 seeded trips, 453–969 m). Output files not kept |
| Live browser check (`1280×800` & `390×844`) | Pass | 2026-12-07 | Leatherback: `Sight`, "100% Flipper Effort… beats its front flippers", neutral temp tooltip, "Nova Scotia Shelf"; elephant seal "hind flippers"; tuna "100% Tail Effort" at 390 px with no horizontal overflow; field guide "Prey 0/22" / "Neighbors" and neutral subtitle. Only console error is the browser pane's service-worker registration ("unknown error … fetching the script"), not touched by this fix |
| Local checkpoint commit (`fix(known-text-leaks): implemented`) | Done | 2026-12-07 | b2d340d |
| `/check-code 20261207 plans/fixes/known-text-leaks` | PASS | 2026-12-07 | Reviewed b2d340d; Must-Fix: 0; Should-Fix applied: Armhook Squid range 450–980 m to match narwhal hunt depths and the mission card, §2 Gemini glide wording synced; deferred: none |
| `/check-ui plans/fixes/known-text-leaks 20261207 http://localhost:8123` | PASS | 2026-12-07 | Reviewed 95054ec (code as built at 33c05d5; served by Vijay's `npm start`). Live, window visible: full leatherback shelf dive (3 hunts, foraging + repositioning + ascent) shows only `Sight`, Flipper wording, 99.3 % smooth (10 s, longest frame 33 ms); sailfish ch 2 badge reads `Dark Flank Flash • Before Attack` at 1280×800 and 375×812; Gemini card, temp tooltip, field guide, deep link + Back OK; no failed requests. Must-Fix: 0. Deferred: (1) pre-existing — spotlight badges are not kept clear of organ pills: on a 375 px phone the sailfish badge covers the `♥ Heart` and `Bill tip` pills (the shorter `(C4)` text sat in the same place), goes to the canvas text/type-scale fix; (2) pre-existing — Field Guide tags Arctic prey "Whale Only"; (3) not metered: audio (leatherback click removal is covered by `tests/trajectory.test.ts`), seal glide tooltip live (covered by the text catalog). Only console error is the in-app browser's service-worker registration |
