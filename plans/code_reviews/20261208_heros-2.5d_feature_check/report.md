# `/check-feature` — Hero Divers 2.5D (combined review of 3 specs)

| Field | Value |
| :--- | :--- |
| Feature folders | `plans/fixed/spermy-in-2.5d/` · `plans/fixed/heros-in-2.5d/` · `plans/fixed/heros-2.5d-polish-and-surface/` (reviewed as one feature, slug `heros-2.5d`) |
| Background | `plans/2.5d-migration-blueprint.md`, `rules/standards/{dimensional-rendering,x-ray,canvas-callouts,episode-pacing-and-continuity,episode-platform-and-ux}-spec.md` |
| Code reviewed | `d137584` on `20261208` (worktree `DeepForagers-heros-2.5d-review`, branch `20261208-heros-2.5d-review`) |
| Live URL | `http://localhost:8124/` (fresh `npm run build` of `d137584`) |
| Date | 2026-12-08 |
| Reviewer | Claude (fresh session; did not build the feature) |
| **Verdict** | **PASS AFTER FIXES** — 2 Must-Fix (both small and clear), 7 Should-Fix. Not a pass: the archived review rows stay unproven until a re-check reads PASS. |

---

## 0. Pre-flight, brief and footprint

### Test and smoke results (at `d137584`)
| Command | Result |
| :--- | :--- |
| `npm run typecheck && npm run build` | PASS, 0 errors |
| `npm test` | **398 / 398 pass**, 0 fail |
| `npm run test:ui` | **42 / 42 pass**; `UI_SMOKE_SUMMARY {"score":0,"tripped":false}` |
| Blind walk (own Playwright script) | 8 divers × Typical/Deep/Sleep × Surface/Descent/Hunt-or-Sleep/Ascent × X-Ray on/off × `1280×800` + `390×844` (desktop all 3 modes, phone Typical/Deep/Sleep for whale and Typical for the others) = 48 scenes, 384 screenshots: **0 console errors, 0 page errors, 0 HTTP ≥ 400** |

### Brief
- **Scope:** the coordinator's brief for the user's card answer *"One combined review, all 3 specs"* (2026-12-08 21:51Z): one report judging the finished 2.5D world against all three specs on base `20261208`, plus 7 named checks (§5 below).
- **Confirm gate (Phase 0 step 5):** the user's card answer and that brief fixed the scope, scenes and viewports, so I went on without a separate confirm round. The user may still edit the requirement list; findings are traceable to it.
- **Acceptance scenes:** all 8 Hero Divers in Typical, Deep and Sleep, in Natural and X-Ray, at `1280×800` and `390×844`.
- **Decision Logs:** none of the three `DESIGN.md` files has a Decision Log (they use `FIX_TEMPLATE.md`, which has none). Post-spec decisions were taken from the Antigravity transcript of the building session (`~/.gemini/antigravity/brain/30740743-…/logs/transcript.jsonl`) and tagged `(chat)`.
- **Known gaps (not reported as findings):** the pre-existing `390×844` header Replay/Pause and FAB/Archive overlaps, Atlas legend/label collisions and `#settings-popover` bleed-through deferred in the polish spec's `/check-ui` row.

### Derived footprint
| Source | Files |
| :--- | :--- |
| Named in the three `DESIGN.md` files | `ts/render/depth25d.ts`, `ts/render/divers.ts`, `ts/render/creatures.ts`, `ts/renderer.ts`, `ts/pwa.ts`, `ts/simEngine.ts`, `ts/ui/controllers.ts`, `index.html`, `tests/depth25d.test.ts` |
| Changed by the feature's commits (`118b274 0ab1f0c cfa472d b8248f7 63cc83a 223ec3a daa18ae df7bfc8 3010b6b` + docs `0b81524 ee4fd9a 9476715 cf3cdb0 99a21de d137584`) | the 9 above + `tests/simulation.test.ts` (3010b6b) + docs `plans/2.5d-migration-blueprint.md`, `rules/standards/dimensional-rendering-spec.md` |
| **Footprint check** | Code/test files changed by the feature's own commits: **10**; already named in a `DESIGN.md`: **9** (`tests/simulation.test.ts` not named). |

**Later commits touching the footprint (not the feature's own):** `5de4d87` (atlas-preview-esc-dismiss), `71de1f9`, `9fae74b` (atlas-focus-highlight) — all touch only Atlas code in `ts/ui/controllers.ts` / `ts/app.ts`. **Harmless** to the 2.5D work (they merged in through `b437c87`).

---

## 1. Requirement table (Phase 2 trace, with Phase 1 evidence)

`S` = spermy-in-2.5d, `H` = heros-in-2.5d, `P` = heros-2.5d-polish-and-surface, `(chat)` = decided after sign-off.

| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | S: shared zero-dependency `ts/render/depth25d.ts` (projection, haze, snow/DOF, caustics, sonar, bloom, roll, wildlife depth) | built | `ts/render/depth25d.ts:66-660` | |
| R2 | S/H/P: no per-frame `ctx.filter = 'blur(…)'` | built | runtime probe wrapped the `filter` setter: **0 blur sets** in all 48 scenes; `grep "\.filter\s*="` in `ts/` = 0 hits | |
| R3 | S: bokeh/bloom are once-cached sprites | built | `getSoftSpriteAtlas`, `depth25d.ts:240` (one `createRadialGradient`, cached) | |
| R4 | S: bokeh `< 0.3 ms/frame`; blueprint `~0.6–1.2 ms/frame` desktop, `~1.2–2.2 ms` mobile | partial | §4 perf table: whole-frame JS cost 1.7–2.6 ms (desktop) vs 1.3–1.5 ms for an unrelated episode → **+0.4–1.2 ms**, matching the blueprint for main-thread JS. Bokeh alone not isolable; GPU/raster cost not measurable in headless software rendering | Unverified claim stays a claim; see S7 |
| R5 | S/H: skin fades `1 − 0.74·xa`; bokeh `1 − 0.85·xa` | built | 8× `skinAlpha = max(0.26, 1 − 0.74·xa)` at `divers.ts:509,999,1443,1886,2365,2996,3452,4008` | `drawIceCeilingCaustics` uses `1 − 0.78·xa` (`depth25d.ts:563`) — minor drift, N3 |
| R6 | S: Spermy Tier A form, near/far flippers, caustics, roll | built | `shots/R6-whale-hunt-natural-desktop.jpg`, `shots/R6-whale-hunt-xray-desktop.jpg`; roll `divers.ts:502` | |
| R7 | S: Colossal Squid back/front tentacles + bloom | built | `drawBioBloomLayer` back/front around `drawPrey`, `renderer.ts:2366-2381` | |
| R8 | S: dark zones have no fake sun | built | god-rays only `cameraDepth < 160` (`renderer.ts:2039`) | |
| R9 | S/P: volumetric foreshortened sonar rings | built | `_drawSonarWaves` uses `computeSonarRingRadii` (`renderer.ts:3878`); elliptical rings in `shots/R6-whale-hunt-xray-desktop.jpg` | |
| R10 | S: Logging-pod companions 2.5D | built | `renderer.ts:4639`; `shots/R30-whale-logging-pod-natural-desktop.jpg` | tails, see R30 |
| R11 | S/H/P: PWA precache + cache bump | built | `ts/pwa.ts:7` `v105`, `:38` `depth25d.js`; `index.html:802` `app.js?v=82` | specs cite v103/v104 — doc drift D2 |
| R12 | S: unit tests for depth25d math | built | `tests/depth25d.test.ts` — **12 tests** now | |
| R13 | H: 2.5D water column for all 8 divers (`isHero25d = !state.episode`) in render **and** `hitTestScene` | built | `renderer.ts:411-424`, `:2057`, `:2233-2250` | hit-test not z-ordered, N2 |
| R14 | H: seal / Weddell / narwhal / penguin Tier A + caustics + fade | built | caustics `divers.ts:1135,1581,2103,2633`; shots R23/R24/R26 | |
| R15 | H: leatherback / beaked / bluefin caustics + speculars | built | `divers.ts:3085,3583,4171` | |
| R16 | H: beaked-whale sonar cone only when `sonarActive` (≥ 475 m) | built | `tests/simulation.test.ts:8815-8827` (Radio Silence < 475 m) | |
| R17 | H: narrow 5° narwhal beam no longer clamps (`computeSonarRingRadii`) | built | `depth25d.ts:394`; `tests/depth25d.test.ts:113` | |
| R18 | H: 5 wildlife + 17 prey to Tier B | built (spot-checked) | `creatures.ts` diffs in `63cc83a`; icefish, penguins, orca, toothfish seen on screen | not every one of 17 prey seen on screen in the time box |
| R19 | H: `ringed_seal`, `penguin` never foreground | built | `depth25d.ts:103-104`; `tests/depth25d.test.ts:81-87` | |
| R20 | H: `drawIceCeilingCaustics` + `computeUnderIceCrystalDepth` | built | `depth25d.ts:520-620`; `tests/depth25d.test.ts:124` | 4 per-frame gradients remain, N1 |
| R21 | H: the promised new unit tests (ringed/penguin foreground, sonar radii narrow vs wide, crystal depth) | built | `tests/depth25d.test.ts:75`, `:113`, `:124` (added in `63cc83a`) | brief item 2 |
| R22 | (chat) H: 2.5D multiplane seafloor & benthic garden (user, 14:16–14:17 *"Please do so."*) | built | `223ec3a` (`renderer.ts`) | not described anywhere in `heros-in-2.5d/DESIGN.md` except the Implemented row — D4 |
| R23 | P 1B.1: leatherback far flipper sweeps behind torso, sculpted hind paddles | built / partial | far flipper `divers.ts:2802`; `shots/R21-leatherback-descent-natural-desktop.jpg` | far flipper no longer reads as a dorsal fin; hind paddles read as two upright spikes at the waterline |
| R24 | P 1B.2: penguin far wing never points up | built | `divers.ts:2588-2597` (all control points below the back) | |
| R25 | P 1B.3: bull elephant seal overhanging proboscis; pinniped hind flippers | **partial** | `shots/R23-elephant-seal-natural-desktop.jpg` | proboscis is a small dome on the snout tip, not *"unmistakable overhanging"*; hind flippers OK — S5 |
| R26 | P 1B.4: Weddell splayed hind flippers; no cyan tail ring | built | `shots/R24-weddell-descent-natural-desktop.jpg` | |
| R27 | P 1B.5: beaked head clipped to `traceBody()`; broader fluke; sleep submergence + tuck badge parity | built / partial | clip `divers.ts:3566-3577`; tuck now driven by `breathCount ≥ 2` in `BREATHING`, same step as the *"Flippers tucked!"* popup (`simEngine.ts:3313`, `:6413-6418`); `shots/R25-beaked-whale-sleep-natural-desktop.jpg`, `shots/R30-beaked-whale-surface-natural-desktop.jpg` | at the surface the whale still rides half above the waterline with the bright waterline band across its back (`breathTargetDepth` 1.4 → 2.4 m only) — N4 |
| R28 | P 1B.6: narwhal duplicate *"5° Laser Sonar"* tag removed; peduncle dot gone | built | `simEngine.ts:3981` guard; runtime probe: **max 1** *"Laser Sonar"* string per frame in all narwhal scenes; `shots/R26-narwhal-grid-desktop.jpg` | |
| R29 | P 1B.7: bluefin recessed operculum, rim-lit fins; (chat) Tier C schoolmates | built | `shots/R27-bluefin-surface-natural-desktop.jpg`; `renderer.ts:2300`, `:4019` | |
| R30 | P (chat, Pass A playtest): all cetaceans get 3/4 horizontal flukes | **partial** | `shots/R30-beaked-whale-surface-natural-desktop.jpg`: in level swimming the beaked whale's tail is a symmetric upper/lower V (reads as a fish/shark caudal fin); `shots/R30-whale-logging-pod-natural-desktop.jpg`: pod companions keep V-fork tails | S4 |
| R31 | P 1A.6: spotlight halos on parallaxed wildlife use `projectCreatureScreenX` | built | `renderer.ts:255-263`; `tests/depth25d.test.ts:183` asserts spotlight position hit-tests the same creature | |
| R32 | P 1A.7: roll foreshortening on all 8 divers | built | 8 call sites `divers.ts:502…4031` | |
| R33 | P 1A.9: no `skinAlpha²` on dorsal caustics | built | 7 divers: `causticAlpha` no longer × `skinAlpha` (`divers.ts:1135…4171`); Spermy keeps `× skinAlpha` (`:674`) but has no outer `globalAlpha *= skinAlpha`, so it is a single multiply | |
| R34 | P 1C.1: no *"our sperm whale"* text in the leatherback dive | built | own branch `simEngine.ts:3466-3467`; regression test `tests/simulation.test.ts:8829-8851`; walk saw no other-diver identity text in the leatherback dive | brief item 4; guard blind spot, S2 |
| R35 | P 1C.2: penguin status/ghost pill clears the story-card heading | **changed** | `controllers.ts:446-461`; live probe in §3 | the fix clamps the ghost's travel to `dy ≤ 0`, so on **every** experience the ghost now stops above the card instead of gliding into the Archive box — **M1** |
| R36 | P B1.1/B1.2: multiplane waterline; `cameraX` parallax for sky, icebergs, clouds, god-rays | built | `renderer.ts:2026`, `:2044`, `:2495`, `:3210-3237` (2 planes, parallax 0.15 / 0.35) | |
| R37 | P B1.3–B1.6: aurora curtains, ice-hole collars, kelp/brash ice, refractive bubbles, blow plumes | built (spot-checked) | ice-hole collars visible in Weddell/narwhal surface shots | not each element inspected |
| R38 | P B2.1 [INCLUDED, ~80 % factual]: echo-return shimmer, never presented as literal fact | built | `renderer.ts:2370-2379` (toothed whales only, codas ignored — `depth25d.ts:638`); **no on-screen text** names it (all `fillText` strings captured in 48 scenes) | brief item 3 |
| R39 | P B2.4 [INCLUDED, ~80 % factual]: thermocline "glass lens" shimmer, never presented as fact | built | `renderer.ts:3776`; only on-screen text is the pre-existing label *"Thermocline / Halocline • -1.3°C → +0.7°C"* (since `015b21b`, 2026-11-26), which names the layer, not the optics | |
| R40 | P B2.2 [CUT]: no sunbeams down to ~200 m | absent ✓ | god-ray cutoff **lowered** 280/220 → 160 m (`df7bfc8`) | |
| R41 | P B2.3 [CUT]: no bioluminescent slipstream wake | absent as new work ✓ / **but a near-identical effect already ships** | `simEngine.ts:6555-6583` (`emitBiolumWake`, spotlight *"Bioluminescent Wake ✨"* / *"Microscopic Dinoflagellates Light Up!"*, since `529615d`, 2026-11-26); `shots/F-penguin-leatherback-phone.jpg` (2nd panel) | its copy states as fact the continuous glowing trail the spec rates ~80 % factual — S6, D5 |
| R42 | All: archival gate — `/check-code` and `/check-ui` at `PASS` on a clean tree | **not met as recorded** | §5.1 | **M2** |
| R43 | Docs: `REQUIREMENTS.md`, template and `AGENTS.md` describe shipped behavior / new standard items | **missing** | `grep -n "2.5D" REQUIREMENTS.md` = 0; `DESIGN_TEMPLATE.md` §11.6 lacks the three new 2.5D checklist items of `dimensional-rendering-spec.md:72-74` | S3 |

---

## 2. Findings

### Must-Fix
**M1 — The Story-Archive ghost pill no longer glides into the Archive box, on every experience (escaped: `/check-code`, `/check-ui` of `3010b6b`; no test).**
- `ts/ui/controllers.ts:449` sets `startTop = cardTop − 32`, and `:461` sets `dy = min(0, (cardTop − 32) − startTop)`, which is `0` whenever the card is more than 40 px below the top of the window. The ghost only slides sideways, 32 px **above** the card.
- Live probe (penguin, Typical, no seeking, 25 s): desktop `1280×800` ghost transform `translate3d(789px, 0px, 0px)`, final ghost `y ≈ 636` while `#btn-story-archive` is at `y = 743`; phone `390×844` ghost ends at `y ≈ 552`, archive at `y = 791`.
- Expected: `episode-platform-and-ux-spec.md:26` — *"the previous beat MUST be archived into … `#btn-story-archive` … with the ghost-pill glide animation"*; `REQUIREMENTS.md:201` — *"a … ghost pill glides into a bottom-right Story Archive box"*.
- Why it matters: this is shared code for every Hero Diver and Rare Ocean Episode; a penguin-only clearance fix (§1C.2) changed the archive cue everywhere.
- Fix: keep the raised start, but aim the glide at the Archive box (restore `dy = toRect centre − start centre`), or route the ghost around the heading (e.g. animate in two legs) — then re-check penguin's clearance.

**M2 — The heros-in-2.5d / spermy-in-2.5d review rows say `PASS` for reviews that did not run as recorded (brief item 1; escaped: the archival gate itself).**
Evidence from the building session's transcript (`~/.gemini/antigravity/brain/30740743-da05-44c4-b406-77bfc6e4d05f/`):
- The *"Please do not run check-code or check-ui"* line came from the remote session that built `63cc83a`. Later, at 14:26 local, the user wrote *"…get started on the post implementation tests"*, so running the reviews then was allowed.
- **`/check-code` never ran as a separate review.** The agent read the skill at 14:27:04, ran `git diff --stat` at 14:27:54, and at 14:27:57 announced *"Completed the `/check-code` inside review … 0 Must-Fix"* — **46 s later, without reading the diff of `223ec3a` or `daa18ae`**. The two "deferred" items in the row (`skinAlpha²`, 4 gradients) come from the user's earlier informal *"quick review"* of `63cc83a` only (14:12–14:13, steps 251-265).
- **`/check-ui` did run** (browser subagent `8c6b0777`, 14:27–14:39, `localhost:8129`). It returned **`PASS AFTER FIXES`** with 3 Should-Fix items (pill vs. story-card overlaps on penguin/whale, a bluefin X-Ray pill overlap, phone badge/FAB overlaps). The rows record **`PASS`** and relabel those items *"pre-existing"*, which the subagent never said. (By the skill's own definition 0 Must-Fix means `PASS`, so the subagent's label was itself wrong; but the row should quote the real result and must not call new findings pre-existing.)
- That subagent visited only whale, bluefin, Weddell, narwhal and penguin. The rows' *"across all 8 divers"* is not backed by it (elephant seal, leatherback and beaked whale were not walked).
- The spermy row reuses the **same** single review (identical text, `daa18ae`), though spermy's own review was never run separately.
- Fix: correct the review rows in both `DESIGN.md` files (proposed text in §6) and cite this report as the combined inside + outside review that now covers all three specs.

### Should-Fix
**S1 — `"500 m — Typical Sperm Whale Hunting Grounds"` shows in the Elephant Seal, Weddell, Narwhal and Penguin dives** (pre-existing since the first commit; escaped: runtime text guard).
- `ts/renderer.ts:3288` default marker list; seen live in the seal, Weddell, narwhal and penguin dives (`shots/F-depth-marker-sperm-whale-in-penguin-desktop.jpg`, bottom-right). The same default list also shows *"Seal Record: 2,388 m"* to non-seal divers that reach 2,000 m.
- Fix: per-diver marker lists (as already done for bluefin and beaked whale), or neutral wording.

**S2 — The runtime text guard cannot see two kinds of on-screen text, which is how the *"our sperm whale"* leak escaped (brief item 4).**
- `tests/fixtures/runtime-text-collect.ts:134-152` seeks to each step and samples 6 s; the **FORAGING SCAN** beat (`beginForagingCurrentStop`, `simEngine.ts:3434`) only fires when a descent levels out at the stop depth, which that window never reaches: `runtime-text.catalog.txt` has **no** *"Horizontal Search"* line for any diver.
- Canvas text drawn only by `ts/renderer.ts` (depth markers, S1) is never collected either.
- The leak itself is fixed and has a targeted regression test (`simulation.test.ts:8829`) for 3 divers only.
- Fix: see Test candidates T1, T2.

**S3 — Docs not updated for the new 2.5D standard and behavior** (escaped: `tests/standards-sync.test.ts`).
- `rules/standards/dimensional-rendering-spec.md:36-43,72-74` gained §3.5 and three checklist items (`ee4fd9a`), but `plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md` §11.6 (lines 183-195) does not mirror them and `AGENTS.md`'s one-line summary of the standard does not mention 2.5D — against the Living Directory Rule.
- `REQUIREMENTS.md` has no description of the shipped 2.5D world (depth snow and lens bokeh, Z-layered wildlife, caustics, ice-ceiling optics, echo shimmer, thermocline lens, sky parallax).

**S4 — 3/4 horizontal flukes not achieved everywhere (R30).** Cuvier's beaked whale in level swimming shows a symmetric upper/lower V tail; logging-pod companions keep V-fork tails. Repro: `?diver=beaked_whale`, Surface, `1280×800`, natural view (`shots/R30-beaked-whale-surface-natural-desktop.jpg`). Expected: P §2 *"Replace symmetric vertical V-fork tails with species-accurate 3/4 horizontal flukes"*. Escaped `/check-ui`.

**S5 — Bull elephant seal proboscis is still a small dome (R25).** `?diver=seal&mode=sleep`, step 3, `1280×800`: `shots/R23-elephant-seal-natural-desktop.jpg`. Expected P 1B.3 *"unmistakable overhanging inflatable proboscis"*.

**S6 — The bioluminescent-wake spotlight states a stylised effect as plain fact** (pre-existing, but it is exactly the effect P B2.3 cut). `simEngine.ts:6580-6583`: *"Below 180 m, beating {limbs} stir bioluminescent plankton into a glowing cyan wake!"*, plus a continuous wake trail. The polish spec's own reality note says such light is *"usually fainter and more sporadic than a continuous glowing trail"*. Fix: hedge the copy (*"can spark…"*) and add a Science Claims row, or record that the shipped wake is an accepted stylisation.

**S7 — Performance claims are asserted, not measured.** The blueprint's `~0.6–1.2 ms` and spermy's `< 0.3 ms` bokeh have no recorded measurement; both `/check-ui` runs could not meter rAF. §4 gives a first JS-side measurement; GPU raster on a real device is still unmeasured.

### Nice-to-have
- **N1** `drawIceCeilingCaustics` still builds **4 linear gradients every frame** (`depth25d.ts:579`, the deferred item). Linear gradients per frame in polar surface scenes: 19–42 (vs 6 in an episode). Cache per `(i, quantised sway)` or draw shafts from one cached sprite.
- **N2** `hitTestScene` (`renderer.ts:411-424`) tests creatures in array order, not far-to-near, so where a foreground krill overlaps a far orca the click can open the orca. Iterate the same z-sorted order the renderer uses.
- **N3** Ice-ceiling X-Ray fade uses `0.78` (`depth25d.ts:563`) where the specs say `0.74`/`0.85`.
- **N4** Beaked whale at the surface (Sleep / breathing) still floats half above the waterline with the bright waterline band across its back (`shots/R25…`, `R30…`), the *"bright white streak"* of P 1B.5.
- **N5** God-ray cutoff lowered 220 → 160 m in shared `_drawGodRays` (also used by episodes via `dvmTwilight`) — unrequested, more factual, harmless.

---

## 3. Specific checks requested in the brief

1. **Were check-code / check-ui really run for heros-in-2.5d?** No for `/check-code` (a 46-second announcement without reading the last two commits' diffs); yes for `/check-ui`, but its `PASS AFTER FIXES` was recorded as `PASS` and its findings relabelled pre-existing; spermy's row copies the same review. → M2.
2. **The promised unit tests exist?** Yes: `tests/depth25d.test.ts:75` (ringed_seal/penguin), `:113` (sonar radii narrow vs wide), `:124` (crystal depth), added in `63cc83a`. "9 tests" was true at `daa18ae`; the file now has 12.
3. **~80 %-factual effects not shown as fact; CUT items absent?** Echo shimmer and thermocline lens carry no on-screen text. Extended sunbeams: absent (cutoff now 160 m). Slipstream wake: not added, **but** an equivalent wake with fact-style copy has shipped since 2026-11-26 → S6.
4. **"our sperm whale" leak?** Fixed (`simEngine.ts:3466`) with a regression test. The guard missed it because its collector never reaches the FORAGING SCAN beat → S2. The same blind spot hides the depth-marker leak → S1.
5. **Performance?** No per-frame `ctx.filter` (0 blur sets at runtime). 4 per-frame gradients in `drawIceCeilingCaustics` still there (N1). Measurements in §4.
6. **Per-diver spec claims:** see R23–R35 (far flippers OK; proboscis partial; head clip OK; tuck badge synced in code; single laser tag; spotlight projection OK; skinAlpha² gone; flukes partial; sky/god-ray parallax OK; penguin ghost fix → M1).
7. **Doc drift:** §6 D1–D6.

---

## 4. Performance sample (single process, nothing else running)
Time spent inside `requestAnimationFrame` callbacks (JS + canvas command recording), 4 s per state, headless Chromium (software raster). Desktop frames ran at ~25–50 fps for **every** scene including the baseline, so frame-rate smoothness is **not measurable here**; the per-frame JS cost is.

| Viewport | Scene | Natural median / p95 (ms) | X-Ray median / p95 (ms) | Linear gradients / frame (natural) |
| :--- | :--- | :--- | :--- | :--- |
| 1280×800 | Episode baseline (`coral_spawning` ch 2) | 1.3 / 1.6 | 1.5 / 1.8 | 6 |
| 1280×800 | Whale surface | 2.2 / 3.3 | 2.3 / 3.0 | 32 |
| 1280×800 | Whale hunt | 1.9 / 2.4 | 2.6 / 3.4 | 13 |
| 1280×800 | Weddell surface (ice) | 2.0 / 2.7 | 2.5 / 3.7 | 25 |
| 1280×800 | Narwhal surface (ice) | 2.0 / 2.7 | 2.5 / 3.1 | 19 |
| 1280×800 | Penguin surface | 1.8 / 2.7 | 2.5 / 3.4 | 21 |
| 1280×800 | Bluefin surface | 1.7 / 2.1 | 2.0 / 2.6 | 25 |
| 390×844 | Episode baseline | 1.1 / 1.4 | 1.2 / 1.7 | 6 |
| 390×844 | Whale surface / hunt | 1.6 / 2.3 · 1.4 / 1.7 | 1.7 / 2.1 · 2.0 / 2.5 | 32 · 1 |
| 390×844 | Ice divers (Weddell / narwhal / penguin) | 1.4–1.5 / 1.9–2.1 | 1.7–1.9 / 2.0–2.7 | 16–22 |

Hero-dive JS cost is **+0.4–1.2 ms/frame** over the baseline on desktop size and +0.3–0.8 ms at phone size (on a desktop CPU): in line with the blueprint's desktop figure. Phone-size runs held 60 fps in headless.

---

## 5. Drift hunt (Phase 3)
- **Unrequested behavior:** ghost-pill travel change (M1); god-ray depth cutoff change (N5); seafloor/benthic garden (R22, user-requested in chat but unspecified).
- **Shared-code side effects:** `ts/ui/controllers.ts` story-archive animation → every experience (M1, verified live on penguin, read in code for the rest). `_drawGodRays` → DVM and other sunlit episodes (N5, harmless). `ts/renderer.ts` and `creatures.ts` → episodes run with `isHero25d = false`, so wildlife Z-layering is skipped there; the UI smoke sweep (42/42) covers every experience with no crash or layout failure.
- **Later rot:** `5de4d87`, `71de1f9`, `9fae74b` — Atlas only, harmless.

---

## 6. Proposed spec corrections (for the user to approve; not applied)
- **D1 (M2)** In `plans/fixed/heros-in-2.5d/DESIGN.md` §5 and `plans/fixed/spermy-in-2.5d/DESIGN.md` §4, replace the two review rows' notes with:
  `| /check-code … | NOT RUN AS RECORDED | 2026-12-08 | No separate inside review of daa18ae ran (announced 46 s after start without reading the 223ec3a/daa18ae diffs); superseded by /check-feature combined review, plans/code_reviews/20261208_heros-2.5d_feature_check/report.md. |`
  `| /check-ui … | PASS AFTER FIXES (as returned) | 2026-12-08 | Subagent walk of whale, bluefin, Weddell, narwhal, penguin only, at daa18ae; 3 Should-Fix (pill/story-card, bluefin X-Ray pill, phone badge/FAB overlaps) — not pre-existing; superseded by the combined /check-feature report. |`
  and change the live-browser rows' *"all 8 divers"* to the divers actually walked.
- **D2** `spermy-in-2.5d/DESIGN.md` §2.4: `SHELL_CACHE = v103` → shipped `v104` at `daa18ae` (now `v105` after the polish fix).
- **D3** `plans/2.5d-migration-blueprint.md` §2 *Planned Biome Extensions*: move `drawIceCeilingCaustics` into the toolkit table as **built** (`heros-in-2.5d`), used by Weddell, narwhal and penguin; Brinicle not yet.
- **D4** `heros-in-2.5d/DESIGN.md`: add a line for the chat-approved 2.5D seafloor & benthic garden (`223ec3a`) under §3, and note the test count (9 at `daa18ae`).
- **D5** `heros-2.5d-polish-and-surface/DESIGN.md` §2 B2.3: add *"Note: a bioluminescent wake (`emitBiolumWake`, spotlight `biolum_wake`) already ships since 2026-11-26; this item cut only a stronger, slipstream version."* and §2 *Planned Files Touched*: add `tests/simulation.test.ts`.
- **D6** All three specs lack a Decision Log; add one-line entries for the chat decisions found here (Z-parallax around prey, *"go for broke"* on all small creatures, sleep-pod upgrade, seafloor, Pass A → Pass B split with flukes and bluefin schoolmates).

---

## 7. Test candidates
- **T1** (S2) `runtime-text-collect.ts`: after seeking to Descent, keep stepping until the first `FORAGING SCAN` story fires (or 60 s), so every diver's horizontal-search beat enters the catalog; assert each diver's beat contains its own species name and no other diver's identity token.
- **T2** (S1) Expose `_drawDepthMarkers`' label list as a pure `depthMarkerLabels(diver)` and add it to the collector; the identity table then flags *"Sperm Whale"* outside `diver:whale`.
- **T3** (M1) Unit-test the ghost-path maths (pure helper): the end point lies inside `#btn-story-archive`'s rect and the path clears `.story-title`; or a `tests/ui/smoke.ui.ts` case that records `.story-fly-ghost`'s final rect.
- **T4** (N2) `hitTestScene` returns the nearest (smallest `z`) creature when a foreground and a background creature overlap.

---

## 8. Ready-to-paste review row
`| \`/check-feature plans/fixed/{spermy-in-2.5d,heros-in-2.5d,heros-2.5d-polish-and-surface} http://localhost:8124\` | PASS AFTER FIXES | 2026-12-08 | Reviewed d137584 on 20261208; Must-Fix: 2 (story-archive ghost no longer reaches the archive; review rows misrecorded); report: plans/code_reviews/20261208_heros-2.5d_feature_check/report.md; deferred: S1–S7, N1–N5 |`
