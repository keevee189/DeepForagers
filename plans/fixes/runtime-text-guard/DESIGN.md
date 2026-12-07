# Fix Spec: Runtime Text Catalog & Cross-Species / Cross-Place Guard (`runtime-text-guard`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-06 | Split out of [global-ui-audit-and-guards](../global-ui-audit-and-guards/DESIGN.md) during ideation. Vijay: *"Yes we definitely need more test coverage for such mishaps."* |
| Revisit | Next up | 2026-12-07 | Vijay: *"lets just record these in our design documents and we can revisit them first thing tomorrow"*. Top priority on 2026-12-07, after the `20261206_claude_review_fixes` work. |
| Implemented | Pending | | Commit (`fix(runtime-text-guard): implemented`): |
| Archived | Pending | | |

- **Track:** `Both` (Track A for HUD formatter extraction; Track B for the claims guard)
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md) (callout text), [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md) (HUD, Gemini context)

**Depends on:** Fixes 1, 4 and 5 on `20261206_claude_review_fixes`. Start this spec after they land, so the guard starts green instead of locking in the current leaks.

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
- `ts/ui/controllers.ts`: extract the identity formatters (§2.3)
- `package.json`: the `update:text-catalog` script
- `plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md`: one line on banned phrases
- `tests/simulation.test.ts`: fold the bluefin-only species guard into the new test, or point it there

### Open questions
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
| Seeded-bug check: temporarily put back `No Bends` and the `whale` fallback for the dolphin; the test must fail with a clear message | | | Proves the guard catches the Dec 6 class |
| `npm run typecheck && npm run build && npm test` | | | Report how much time the new test adds |
| Live browser check (`1280×800` & `390×844`) | | | HUD text unchanged after the formatter extraction |
| Local checkpoint commit (`fix(runtime-text-guard): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/runtime-text-guard` | | | |
| `/check-ui plans/fixes/runtime-text-guard <base-branch> <url>` | | | Shipped file `controllers.ts` changed, so required |
