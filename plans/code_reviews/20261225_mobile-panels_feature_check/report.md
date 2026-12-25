# Independent Feature Check: `mobile-panels`

- **Feature folder:** `plans/features/mobile-panels`
- **Branch / Reviewed SHA:** `20261225-mobile-panels` at `ec5eb95` (built from `299fbf0`)
- **Live URL:** `http://localhost:8129` (Antigravity local server)
- **Date:** 2026-12-25
- **Reviewer:** Antigravity, Gemini Neon (Medium) *(proceeding per Vijay's confirmation; builder was Gemini Neon (medium))*
- **Verdict:** **PASS AFTER FIXES**

---

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Desktop (`1280×800`) new rows: Blue Whale, Hammerhead, Iguana, Emperor Penguin | R2, R11 | PASS | Live walk + `shots.mjs`: Blue Whale left card `"4 bpm"`, Hammerhead side card `"Heart: normal"` (no 44/18 bpm), Iguana Body Heat `"Heart: slow / Salt gland: filling"`, Penguin vitals `"Air coat sealed"` → `"2× boost"` on ascent (`key 4`) |
| T2 | Upright phone (`390×844`) — 10 story panel rules & clearance | R3, R4, R5, R6, R8 | PASS | All 10 stories captured (`shots.mjs`): Hammerhead tappable (`Heart normal`, `Core 26.2°C`, no top-down view); 8 non-tappable small panels at top-right (`y=120`); Orca Wave skips small panel & wave card; Barreleye lens top-left clear of `Eyes 90°` |
| T3 | Sideways phone (`844×390`) — story panels X-Ray on vs off & clearance | R3, R5, R6, R8 | FAIL | X-Ray off hides story panels (`blue_whale_gulp`, `hammerhead_breath_hold`); Hammerhead 2-row non-tappable & Orca `Ice floe 100%` appear with X-Ray on. **3 landscape overlaps with X-Ray on:** Barreleye (`M1`), Brine Pool (`M2`), Hydrothermal (`M3`) |
| T4 | Hero Diver mobile panels (`390×844` + `844×390`) | R2, R5, R7, R8, R11 | PASS | Sperm Whale sideways `O₂ 69% / Heart 60 bpm` with `xray=0`; Bluefin Tuna upright 2-row tappable (`Heart ram-fed / 2nd Dorsal CRUISE`) + 4-row expanded + sideways 3-row (`O₂ / Heart / 2nd Dorsal`); Penguin upright 1-row (`Air coat sealed` → `2× boost`) + sideways 3-row |
| T5 | Marine Iguana phone (`390×844` + `844×390`) | R2, R5, R11 | PASS | Upright collapsed stays `Body 36.4°C / Water 17°C`; tap opens full Body Heat card with `Heart: slow` and `Salt gland: filling` aligned to top-right corner |
| T6 | Track A edge cases & A11y DOM probe (`390×844` ↔ `844×390`) | R9, R10 | PASS | Hammerhead & Bluefin Tuna `<button aria-expanded>` top/right aligned (`top=120, right=376`), open state persists across `390×844` → `844×390` → `390×844`, `Esc` collapses with 0 trapped focus, URL unchanged; non-tappable panels use `<div role="region" aria-label="…">` *(Should-Fix: `S2` redundant prefix on single-row labels)* |
| T7 | Smoothness (`1280×800`, 60 Hz rAF) & console/network errors | Smoke / Baseline | BLOCKED | Zero console/page/network errors. rAF throttled in SwiftShader/headless rig: Atlas `91.9%` (max `66.7 ms`), Sailfish `91.5%` (max `71.6 ms`), Hammerhead `80.2%` (max `127.9 ms`). Sensor-only `BLOCKED (rig-throttled rAF)` — real-GPU check stays with Vijay on `:8123/?test=true` |
| T8 | Regression smoke & shared-code spot-check (`1280×800`) | Smoke / Baseline | PASS | Atlas (`32` expeditions), Sailfish, and DVM load and play cleanly; Back returns to Atlas with 0 errors |
| C1 | Build-order check, full diff review vs `20261225`, spec fidelity | R1–R11 | FAIL | `plans/fixes/shipped/phone-fixes/DESIGN.md` exists; `sideCards.ts`, `divePanels.ts`, `divers.ts`, `hud.ts`, `scenePanels.ts` match spec except landscape overlaps in `brinePool.ts:775-802`, `hydrothermal.ts:142-167`, `sideCards.ts:220-226` (`M1`–`M3`) |
| C2 | Correctness & Track A state edge cases | R10 | PASS | `ts/simEngine.ts:166,312` reset `diveSideCardOpen = false`; `ts/ui/scenePanels.ts:227` blurs hidden focused buttons; rotation & `Esc` paths clean |
| C3 | Binding standards & Living Directory / `REQUIREMENTS.md` sync | R8, R12 | PASS | `AGENTS.md:20`, `REQUIREMENTS.md:252-256`, `rules/standards/episode-platform-and-ux-spec.md:35,62`, `plans/episodes/DESIGN_TEMPLATE.md:180` updated; 0 active episode designs needing sync; `rules/skills/*.md` compliant *(Nice-to-have: `N1`)* |
| C4 | Code-level performance | Performance | PASS | `ScenePanels.sync()` memoizes via `lastKey` (`ts/ui/scenePanels.ts:98,149,171,183`) so DOM only updates on state/value change; no per-frame listener leaks |
| C5 | Automated test quality & coverage | R13 | FAIL | `npm test` 775/775 pass, `npm run test:ui` 60/62 in sandbox (`N2`). `tests/side-cards-phone.test.ts:124-129,158-166` omits `[844, 390]` for Barreleye lens and only checks `shownCanvasExclusions` membership instead of badge/X-Ray non-overlap (`M4`) |
| C6 | Security & data (`ts/pwa.ts`, DOM text-only) | Security | PASS | `scenePanels.ts` & `hud.ts` use `setAttribute`/`textContent` only (no `innerHTML`). *(Should-Fix: `S1` `SHELL_CACHE` not bumped in `ts/pwa.ts:7` after adding `/dist/render/divePanels.js`)* |
| C7 | Drift hunt (11 extra footprint files, shared-code side effects, later commits) | Drift | PASS | All 11 additional footprint files are direct wiring (`types.ts`, `domCache.ts`, `domRefs.ts`, `01-base-shell.css`, `divePanels.ts`, `heroOverlays.ts`, `renderer.ts`, `pwa.ts`, `sim-hero-divers.test.ts`, word helpers). No later non-feature commits |

---

## Brief, Footprint & Baseline

- **Brief:** Acceptance scenes covered all 10 newly paneled stories, Marine Iguana, Hero Divers (Sperm Whale, Bluefin Tuna, Emperor Penguin), and Atlas/Sailfish/DVM regression across `1280×800`, `390×844`, and `844×390`, incorporating all 7 post-spec decisions from `DESIGN.md`'s Decision Log (`2026-12-25`). `## Also fixed` table is empty.
- **Footprint check:** **28 files** changed on `20261225-mobile-panels` (`299fbf0`, `ec5eb95`); **17** were named in `DESIGN.md` and **11** were direct supporting files.
- **Later commits touching the footprint:** none (unmerged feature branch).
- **Automated baseline:**
  - `npm run typecheck && npm run build && npm test`: **PASS** (775/775 tests, 0 failures).
  - `npm run test:ui` (sandboxed run): **60/62 pass**, 2 unrelated failures (`cuttlefish_hypnosis ch 3` full-card check and `depth-column` scale-scroll `65 !== 0`, `UI_SMOKE_SUMMARY` score 4, threshold 5, not tripped; see `N2`).

---

## Spec Trace (`R1..R13`)

| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Build-order precondition (`phone-fixes` archived) | built | `plans/fixes/shipped/phone-fixes/DESIGN.md` exists | PASS |
| R2 | New rows on desktop & phone (Blue Whale, Hammerhead, Iguana, Penguin) | built | `ts/ui/controllers/hud.ts:761,920-924`, `ts/render/episodes/pelagicHunters/hammerheadBreathHold.ts:79-82`, `ts/render/episodes/sensoryReef/iguanaColdDive.ts:1252-1258`, `ts/render/divers.ts:4018-4020`, T1, T4, T5 | PASS |
| R3 | 10 new small story panels with desktop-matched rows (≤ 2 rows) | built | `ts/render/sideCards.ts:158-213`, T2, T3 | PASS |
| R4 | Small-panel placement (`drawSmallCard`, `UPRIGHT_PHONE_PANEL_TOP_PX`, stable size) | built | `ts/render/sideCards.ts:215-246,312-336`, T2 | PASS |
| R5 | Tap behavior (only Hammerhead/Bluefin upright + existing tappable; others non-tappable) | built | `ts/render/sideCards.ts:286-310`, `ts/render/divePanels.ts:65,80,97`, `ts/ui/scenePanels.ts:74-159`, T2–T6 | PASS |
| R6 | Sideways story panels X-Ray only; Hammerhead top-down & Orca upright wave/small off | built | `ts/render/sideCards.ts:192-195,240`, `ts/render/episodesShared.ts:668-673`, T2, T3 | PASS |
| R7 | Hero Diver mobile panels (all 8 sideways always; Bluefin & Penguin upright/sideways) | built | `ts/render/divePanels.ts:35-103`, `ts/renderer.ts:1167-1172`, T4 | PASS |
| R8 | Exclusions & clearance from HUD, X-Ray labels, badges, Barreleye lens | partial | `ts/render/sideCards.ts:220-226,269-283`, `ts/render/episodes/polarAbyssal/brinePool.ts:775-802`, `ts/render/episodes/polarAbyssal/hydrothermal.ts:142-167`, `shots/M1-landscape.jpg`, `shots/M2-landscape.jpg`, `shots/M3-landscape.jpg` | **FAIL** on `844×390` (`M1`–`M3`) |
| R9 | Screen-reader `<button>` vs `<div role="region" aria-label="…">` | built | `ts/ui/scenePanels.ts:32-64,109-176`, `styles/01-base-shell.css:101-113`, T6 | PASS (`S2` minor label polish) |
| R10 | Track A edge cases (rotation, reset, no history entry, focus blur, corner alignment) | built | `ts/simEngine.ts:166,312`, `ts/ui/scenePanels.ts:204-233`, T6 | PASS |
| R11 | Factual claims (Blue Whale bpm, Penguin `2× boost`, Hammerhead & Iguana words) | built | `ts/episodes/hammerheadBreathHold.ts:12-14`, `ts/episodes/iguanaColdDive.ts:87-95`, `ts/render/divers.ts:4018-4020`, T1, T4, T5 | PASS |
| R12 | Living Directory & `REQUIREMENTS.md` sync | built | `AGENTS.md:20`, `REQUIREMENTS.md:252-256`, `rules/standards/episode-platform-and-ux-spec.md:35,62`, `plans/episodes/DESIGN_TEMPLATE.md:180` | PASS |
| R13 | Automated tests (`tests/side-cards-phone.test.ts` coverage & non-overlap) | partial | `tests/side-cards-phone.test.ts:77-235` | **FAIL** (`M4`: missing `[844, 390]` Barreleye & real badge/X-Ray non-overlap assertions) |

---

## Findings

### Must-Fix

- **M1 — Barreleye `844×390` landscape: new `Eyes` small panel sits directly on top of the "THROUGH THE EMERALD LENS" inset**
  - **Where:** `ts/render/sideCards.ts:220-226`, `ts/render/episodes/sensoryReef/barreleyeThief.ts:579-585`, `tests/side-cards-phone.test.ts:158-166`
  - **What is wrong:** `phoneOnlySmallCardRect()` places `barreleye_thief`'s `Eyes 90°` card on the right at `y = landscapePhoneRightCardY(h, height)` (`x = 718, y ≈ 158, w = 112, h = 44`), directly on top of the right-side Emerald Lens circle (`barreleyeLensGeometry(844, 390)`).
  - **Repro:** `844×390` · `http://localhost:8129/?episode=barreleye_thief&chapter=2&xray=1&test=true` · at 4 s into Ch 2 · `ec5eb95` · [M1-landscape.jpg](shots/M1-landscape.jpg)
  - **Expected (`DESIGN.md` §4.4, `R8`):** The small panel and the Emerald Lens inset do not overlap.
  - **Actual:** `Eyes 90°` sits directly over the top half of the Emerald Lens circle.
  - **Fix:** On landscape phones, place Barreleye's small panel clear of `barreleyeLensGeometry(w, h).rect` (e.g. above the lens circle or on the left margin), and add `[844, 390]` to `tests/side-cards-phone.test.ts:160`.
  - **Escaped:** `check-ui`, `tests/side-cards-phone.test.ts`.

- **M2 — Brine Pool `844×390` landscape: new `Salt` small panel sits directly on top of the `"OCEAN SEAWATER (ABOVE FRONTIER)"` callout box**
  - **Where:** `ts/render/sideCards.ts:220-226`, `ts/render/episodes/polarAbyssal/brinePool.ts:775-802`
  - **What is wrong:** `brinePool.ts:789-802` lays out its right-side X-Ray callout cards (`OCEAN SEAWATER (ABOVE FRONTIER)` and `ANOXIC BRINE LAKE · SALT BEATS HEAT`) using only `rctx.hudLayout.obstacles` (DOM HUD boxes) and ignores `shownCanvasExclusions()` / `phoneOnlySmallCardRect()`.
  - **Repro:** `844×390` · `http://localhost:8129/?episode=brine_pool&chapter=2&xray=1&test=true` · at 4 s into Ch 2 · `ec5eb95` · [M2-landscape.jpg](shots/M2-landscape.jpg)
  - **Expected (`DESIGN.md` §4.4 & §4 Tests, `R8`/`R13`):** X-Ray callouts keep clear of the phone panel at `844×390`.
  - **Actual:** `Salt 165 PSU` sits directly over the middle of `"OCEAN SEAWATER (ABOVE FRONTIER)"`, obscuring its text.
  - **Fix:** Include `shownCanvasExclusions(ep, viewportWidth, viewportHeight, sideCardAlpha(xrayAlpha, viewportWidth, viewportHeight) > 0.02)` when placing `brinePool.ts`'s right-side X-Ray callouts (or place the small panel clear of them on compact landscape).
  - **Escaped:** `check-ui`, `tests/side-cards-phone.test.ts`.

- **M3 — Hydrothermal `844×390` landscape: new `Vent` small panel overlaps the `"380°C • 241 atm (No Boil!)"` callout pill**
  - **Where:** `ts/render/sideCards.ts:220-226`, `ts/render/episodes/polarAbyssal/hydrothermal.ts:142-167`
  - **What is wrong:** `hydrothermal.ts:149-150` places the `"380°C • 241 atm (No Boil!)"` badge at fixed coordinates (`boxX = Math.min(viewW - boxW - 14, baseScreenX + 178)`, `boxY = floorY - 216`) without consulting `shownCanvasExclusions()` / `phoneOnlySmallCardRect()`.
  - **Repro:** `844×390` · `http://localhost:8129/?episode=hydrothermal&chapter=2&xray=1&test=true` · at 4 s into Ch 2 · `ec5eb95` · [M3-landscape.jpg](shots/M3-landscape.jpg)
  - **Expected (`DESIGN.md` §4.4 & §4 Tests, `R8`/`R13`):** Callouts and badges do not overlap the phone panel at `844×390`.
  - **Actual:** `"380°C • 241 atm (No Boil!)"` overlaps the top edge and text of `Vent 380°C`.
  - **Fix:** Offset `boxY` (or `boxX`) in `hydrothermal.ts:149-150` clear of `shownCanvasExclusions(...)` on compact landscape.
  - **Escaped:** `check-ui`, `tests/side-cards-phone.test.ts`.

- **M4 — Missing real badge & X-Ray label non-overlap test at `390×844` and `844×390`**
  - **Where:** `tests/side-cards-phone.test.ts:124-129, 158-166`
  - **What is wrong:** `DESIGN.md` §4 Tests (`R13`) requires: *"Badges and X-Ray labels do not cover a panel at `390×844` and `844×390`."* The test file only checks that `phoneOnlySmallCardRect()` appears in `shownCanvasExclusions()` and checks Barreleye's lens only at `[320, 568]` and `[390, 844]`, omitting `[844, 390]` and never exercising `placeSpotlightBadge()` or `layoutXrayOrganPills()` against the new panels.
  - **Failure scenario:** Any custom story callout or inset on `844×390` (as in `M1`, `M2`, `M3`) overlaps the panel while tests stay green.
  - **Fix:** Add `[844, 390]` to the Barreleye lens non-overlap test, and assert `placeSpotlightBadge()` and `layoutXrayOrganPills()` never overlap any new story or dive phone panel rect at `390×844` and `844×390`.
  - **Escaped:** `check-code`.

### Should-Fix

- **S1 — `SHELL_CACHE` not bumped in `ts/pwa.ts`**
  - **Where:** `ts/pwa.ts:7, 159`
  - **What is wrong:** Adding `'/dist/render/divePanels.js'` to `SHELL_PRECACHE_URLS` and modifying shipped shell files without bumping `SHELL_CACHE` (`deepforagers-shell-v175` → `deepforagers-shell-v176`) leaves returning PWA clients reusing the old cache name.
  - **Fix:** Bump `SHELL_CACHE` to `'deepforagers-shell-v176'` in `ts/pwa.ts:7`.
  - **Escaped:** `check-code` (§7 Security & Data).

- **S2 — Redundant `aria-label` prefix on single-row phone panels**
  - **Where:** `ts/ui/scenePanels.ts:131, 141`, `ts/render/divePanels.ts:73, 77`, `ts/render/sideCards.ts:195, 197`
  - **What is wrong:** Screen-reader labels repeat the row name when a single-row panel's `name` matches its `row.label` (observed: `"Air coat: Air coat sealed"` on Emperor Penguin upright; same pattern on Orca Wave `"Ice floe: Ice floe 100%"` and Thresher `"Tail speed: Tail speed 34 km/h"`).
  - **Fix:** Omit the repeated `row.label` when `rows.length === 1` and `row.label.toLowerCase() === name.toLowerCase()`.
  - **Escaped:** `check-code` / `check-ui`.

### Nice-to-have

- **N1 — `igDrawThermometer` new rows use `system-ui` instead of bundled `Nunito`/`Outfit`** (`ts/render/episodes/sensoryReef/iguanaColdDive.ts:1254`; matches the pre-existing `Water` line right above it).
- **N2 — Sandboxed `npm run test:ui` showed 2 unrelated failures (`60/62`)**: `cuttlefish_hypnosis ch 3` full-card check and `depth-column` scale-scroll (`65 !== 0`); neither path was touched by `mobile-panels`. Re-verify clean 62/62 at the day-branch merge gate.

---

## Test Candidates

1. **`tests/side-cards-phone.test.ts` — Barreleye landscape lens clearance:** add `[844, 390]` alongside `[320, 568]` and `[390, 844]` asserting `!rectsOverlap(barreleyeLensGeometry(w, h).rect, phoneOnlySmallCardRect(ep, w, h))`.
2. **`tests/side-cards-phone.test.ts` — Badge & X-Ray pill non-overlap at `390×844` and `844×390`:** run `placeSpotlightBadge()` and `layoutXrayOrganPills()` with `shownCanvasExclusions()` / `divePhonePanel().rect` and assert zero rect intersection with the active phone panel.
3. **Brine Pool & Hydrothermal landscape callout clearance:** extract or test the callout rect placement helpers against `phoneOnlySmallCardRect(ep, 844, 390)` to assert zero overlap.

---

## Proposed Spec Corrections

None needed — `DESIGN.md` and its Decision Log already describe the intended behavior accurately.

---

## Answers

| Finding | Builder: answer | Builder: commit or reason | Vijay | Reviewer: sign-off |
| :--- | :--- | :--- | :--- | :--- |
| M1 | fixed | `3636f69` | 2 (move Eyes 90° above lens at top right) | ok: clear of the lens at 844×390 (Ch 1–4), 740×360, 390×844; putting the bug back fails the test |
| M2 | fixed | `3636f69` | 2 (move Salt 165 PSU above X-Ray cards at top right) | ok: Salt panel clear of both cards at 844×390 (Ch 1–4), 740×360, 390×844; 1280×800 looks right; putting the bug back fails the test |
| M3 | fixed | `3636f69` | 2 (move Vent 380°C to top right + exclusion-aware pill) | ok: pill sits below the Vent panel at 844×390 (Ch 1–4), 740×360, 390×844; putting the bug back fails the test |
| M4 | fixed | `3636f69` | Ok (clear-cut) | ok: the badge/pill test fails when the panel is taken out of the exclusions |
| S1 | fixed | `3636f69` | Ok (clear-cut) | ok: v175 → v176, update browser tests 8/8 |
| S2 | fixed | `3636f69` | Ok (clear-cut) | ok: read in the page: "Air coat: sealed", "Ice floe: 100%", "Tail speed: 34 km/h" |
| N1 | fixed | `3636f69` | match the theme (Nunito) | ok: no `system-ui` left in the thermometer; seen at 1280×800 and 390×844 |
| N2 | not fixed | unrelated sandbox UI smoke failures; re-verify 62/62 at merge gate | Ok | dropped (Vijay: "Ok"): not caused by this branch. The full-card check also failed once on the day branch (`c85c591`); its `texts()` helper samples only 0.5 s of drawing (phone-view F8). With a retry there, in a scratch copy, the whole test passes |

---

## Ready-to-Paste Review Row (`plans/features/mobile-panels/DESIGN.md`)

`| \`/check-feature plans/features/mobile-panels http://localhost:8129\` | PASS AFTER FIXES | 2026-12-25 | Reviewed ec5eb95 on 20261225-mobile-panels; Must-Fix: 4 (M1–M4); report: plans/code_reviews/20261225_mobile-panels_feature_check/report.md; deferred: none; blocked: T7 (rig-throttled rAF) |`

---

## Sign-off notes

- **Reviewer:** Claude, Opus 5.6 (effort unknown), new session, took over from Antigravity (out of quota). Did not build or fix any of this.
- **Checked:** `git diff ec5eb95 c507e78`, all 7 new `## Also fixed` rows, on a fresh build served at `http://localhost:8124` (`:8129` was not running).
- **Tests:** typecheck, build and `npm test` 778/778. Browser suite 60/62: the full-card check (see N2), and a 25 s timeout in Quick Tour while other browser jobs ran, which passed 2 of 2 when run again. No console or page errors in the walk.
- **Still blocked:** T7 smoothness (rig-throttled rAF), left for Vijay on a real GPU.

Signed off: Claude, Opus 5.6 (effort unknown), 2026-12-25, at c507e78
