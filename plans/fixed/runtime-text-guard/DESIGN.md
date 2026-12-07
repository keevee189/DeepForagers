# Fix Spec: Runtime Text Catalog & Cross-Species / Cross-Place Guard (`runtime-text-guard`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-06 | Split out of [global-ui-audit-and-guards](../../fixes/global-ui-audit-and-guards/DESIGN.md) during ideation. Vijay: *"Yes we definitely need more test coverage for such mishaps."* |
| Revisit | Next up | 2026-12-07 | Vijay: *"lets just record these in our design documents and we can revisit them first thing tomorrow"*. Top priority on 2026-12-07, after the `20261206_claude_review_fixes` work. |
| Fix Spec | Approved | 2026-12-07 | Vijay: *"fix spec approved"*, after accepting the suggested answers to the three open questions (one catalog file; time per chapter; narration left out). |
| Implemented | Done | 2026-12-07 | Commit (`fix(runtime-text-guard): implemented`): see git log on `20261207-runtime-text-guard` |
| Archived | Done | 2026-12-07 | Vijay: *"verfied. archive the fix"*. Moved `plans/fixes/` → `plans/fixed/` |

- **Track:** `Both` (Track A for HUD formatter extraction; Track B for the claims guard)
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md) (callout text), [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md) (HUD, Gemini context)

**Depends on:** Fixes 1, 4 and 5 on `20261206_claude_review_fixes`. Start this spec after they land, so the guard starts green instead of locking in the current leaks. *(Met: merged into this branch via 248af9b.)*

### Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-07 | One catalog file, grouped `## shared` → `## <experience> / all stops` → `## <experience> / <stop>` | One file per experience | Vijay accepted the suggestion. Hoisting repeated lines keeps it ~3,500 lines. |
| 2026-12-07 | Sample each episode chapter **end to end** (every 0.5 s) and each dive step for 6 s, not 2 s per stop | 2 s per stop (the suggestion) | The whole run adds ~1.5 s to `npm test` (limit 5 s), and 2 s missed most of each chapter's spotlights. |
| 2026-12-07 | Narration left out of the catalog | Including WAV script text | Vijay accepted; `NARRATION_CUES` checks already cover it. |
| 2026-12-07 | Numbers masked as `#` in the catalog; the guard checks the raw text | Raw numbers in the catalog | Physics tweaks would otherwise churn hundreds of lines; wording changes still show. |
| 2026-12-07 | Episodes read twice, entered with `whale` and with `seal` | One diver | `createEpisodeTripState` takes the hero from the visitor's last pick (`whale` / `seal`, else `seal`); `recommendedDiver` is unused. |
| 2026-12-07 | Identity tokens narrowed from §2.2's examples: `Lungs` → `lung volume` / `fresh air` / `exhaled` / `blowhole`; `breath-hold` dropped; added `Flukes`, `Whiskers`, `Elephant seal`, `Arctic` vs `Antarctic` | §2.2's exact words | `breath-hold` appears truthfully in the bluefin prompt ("no breath-hold lung store") and the hammerhead title; bare `lungs` matched true negations. |
| 2026-12-07 | Only text **visible in that mode** is collected (episodes hide `.hud-left` vitals) | Every HUD field | Avoids false leaks from hidden elements. |
| 2026-12-07 | 71 leaks already shipping are listed line by line in `KNOWN_LEAKS`; a stale entry fails the test | Fixing them here; allow-listing whole experiences | Fixing them changes visible text and science wording, which needs its own fix spec. Line-level entries keep new leaks failing. |
| 2026-12-07 | **Deviation:** also moved the live-scene fact data (`app.ts`) and Gemini chat snapshot (`controllers.ts`) into a pure `ts/ui/sceneText.ts`, and bumped `SHELL_CACHE` to v102 for the two new modules | Rebuilding the Gemini snapshot inside the test | A test-only copy could drift from the app. The move is verbatim. |

## 1. Problem & Root Cause
Every Must-Fix leak in [claude_review.md](../../code_reviews/20261206/claude_review.md) was **text** that shared code wrote for the wrong animal or place: `Polar Surface`, `Bull Sperm Whale`, `No Bends` (marked Refuted in its own design), `1.7/s • 10 kHz` sperm-whale sonar on the beaked whale, `0% Lungs` for a fish, `-50% O₂` with no source.

The existing guard ([callout-and-species-guards](../../fixed/callout-and-species-guards/DESIGN.md)) checks only `bluefin_tuna`, and only static tables (`DIVER_SPECS`, `WHALE_ADAPTATIONS`, `NARRATION_CUES`). Text built **at run time** (HUD lines, spotlight and popup labels, the Gemini system prompt) is never checked for any experience. Nothing in a feature's diff shows it either, because the text comes from code the feature didn't touch.

## 2. Proposed Fix & Files Touched

### 2.1 Runtime text catalog (snapshot)
A new test, `tests/runtime-text.test.ts`, drives every hero (`DiverSpecies`) and every deep story (`RareEpisodeId`) through each chapter or dive step headlessly (`createDiveTripState` / `createEpisodeTripState` → `seekEpisodeToChapter` / `seekDiverToStep` → `stepSimulation` for a few seconds). At each stop it collects:
- spotlight and popup texts (`state.popups`, spotlight specs);
- HUD text from the pure formatters in §2.3;
- the Gemini prompt (`buildSystemInstruction`) and the Gemini header and intro.

It writes them, sorted and with duplicates removed, to `tests/fixtures/runtime-text.catalog.txt`, grouped as `## <experience> / ch<n>`. The test fails when the output differs from the committed file. `npm run update:text-catalog` rewrites it.

**Why:** any change to shared code that alters what an older experience says then shows up as a readable diff in that feature's own branch, where `/check-code` reads it. That's the day it happens, not a week later.

### 2.2 Identity and claims guard
In the same test, a hand-kept table `tests/fixtures/text-guard.ts`:
- **Identity tokens:** words tied to one animal or place, each with the experiences allowed to show it. For example: `Sperm Whale`, `spermaceti`, `10 kHz` → `whale` and the episodes that really star a sperm whale; `Polar`, `Antarctic`, `Arctic` → polar experiences only; `Lungs`, `breath-hold`, `blowhole` → air-breathers only; `gill` → fish only.
- **Banned claims:** each experience's Cut and Refuted phrases from its `DESIGN.md` Science Claims Table, seeded with today's known ones (`No Bends` for `beaked_whale`; the C4/C5 wording for `dolphin_mud_ring`; `-50% O₂` for `beaked_whale` unless a row gets added).

The test fails when a token appears in an experience that isn't on its allow list, or when a banned claim appears anywhere in that experience's catalog.

**Process change:** when a design marks a claim Cut or Refuted, that same change adds the phrase to `text-guard.ts`. Add one line to the `DESIGN_TEMPLATE.md` Science Claims instructions saying so.

### 2.3 Pure HUD formatters (needed for §2.1)
HUD text is built inline in `ts/ui/controllers.ts` (about 90 `textContent` writes), so a Node test can't reach it. Pull out only the formatters that carry **identity** (zone and light label around `controllers.ts:714–729`, the region line, the diver and sonar telemetry line, the brand and header line) into small pure functions `(state, episode) → string`. The controller calls them unchanged. No DOM or behaviour change.

### Files touched
- New: `tests/runtime-text.test.ts`, `tests/fixtures/runtime-text.catalog.txt`, `tests/fixtures/text-guard.ts`
- New: `ts/ui/hudText.ts` (`buildHudIdentityText`, `buildBrandText`) and `ts/ui/sceneText.ts` (`buildLiveSceneFactData`, `buildChatSnapshot`, `FactPopupData`)
- `ts/ui/controllers.ts`: extract the identity formatters (§2.3) and the chat snapshot builder
- `ts/app.ts`: brand line and live-scene fact data now call the pure builders
- `ts/pwa.ts`: precache the two new modules; `SHELL_CACHE` → v102
- `package.json`: the `update:text-catalog` script
- `plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md`: one line on banned phrases
- `tests/simulation.test.ts`: the bluefin static-table guard stays (it covers narration, which the catalog does not) and points to the new test

### Open questions (resolved 2026-12-07, see Decision Log)
1. Should the catalog be one file, or one per experience? One file is easier to review; per experience keeps diffs local.
2. Seconds of `stepSimulation` per chapter stop: enough to show the main spotlight, but short enough that `npm test` stays fast (target ≤ 5 s added).
3. Should narration `.wav` script text also go into the catalog? It's already covered by `NARRATION_CUES` checks, so probably not.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** The formatter extraction keeps inputs and outputs identical: the same text for every state, checked by the catalog before and after the extraction.
- [ ] **Idempotency & Re-Entry:** The formatters are pure. Nothing is stored or reset.
- [ ] **History & Focus Hygiene:** `N/A — no overlay, history or focus changes`.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** No rendering, timing or narration change. The callout text checked against `canvas-callouts-spec.md` is unchanged.
- [ ] **Factual claims & telemetry:** The banned-claims list matches each experience's Science Claims Table (Cut and Refuted rows).

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Seeded-bug check: temporarily put back `No Bends` and the `whale` fallback for the dolphin; the test must fail with a clear message | Pass | 2026-12-07 | Seeded `No Bends` on the beaked whale, `Polar Surface` in the dolphin zone pill and `Active Diver` in the dolphin Gemini prompt: catalog, identity and banned-claims tests all failed, naming `Sperm whale`, `Elephant seal`, `Polar` and `No Bends`. Reverted. |
| `npm run typecheck && npm run build && npm test` | Pass | 2026-12-07 | 365/365. The new test file runs in ~1.5 s (incl. the determinism re-run). |
| Live browser check (`1280×800` & `390×844`) | Pass | 2026-12-07 | 8 routes (4 heroes, 4 episodes) × 2 viewports on this branch vs. 248af9b: zone pill, light label, brand, sense, lungs label and value, sonar, HR, temp, pressure, glide chip identical (numbers masked); one timing-only sonar difference. No page errors. |
| Local checkpoint commit (`fix(runtime-text-guard): implemented`) | Done | 2026-12-07 | ac25521 |
| `/check-code 20261207 plans/fixes/runtime-text-guard` | PASS | 2026-12-07 | Reviewed ac25521; Must-Fix: 0; deferred: guard self-test with synthetic lines per token; guard every prey name per diver (catalog sees one seeded trip); `typical` dive mode not sampled; hoist `EPISODE_SCENE_FEATURE_ID` to module scope |
| `/check-ui plans/fixes/runtime-text-guard 20261207 http://127.0.0.1:8123` | PASS | 2026-12-07 | Reviewed ac25521 (built from ac25521); Must-Fix: 0; smoothness 97.5–99.3 %, longest frame 33 ms; audio not metered (no audio change); deferred: none |
