# Micro-Spec: Ask Out Loud Per-Episode Hint Tests, Dead Key Removal & `resetTrip()` Cleanup (`ask-out-loud-hint-tests`)
- **Status:** Implemented (2026-12-19 — built by the big model in `/check-fixes 20261219-micro-bench-2` after two local timeouts; approved 2026-12-16 — Vijay: *"approve ask-out-loud-hint-tests"*)
- **Suitability:** local-ok — 2-line production edit in `ts/voiceDock.ts`, 1-line dead-key cleanup in `tests/ui/smoke.ui.ts`, and unit tests reusing the existing `VoiceDockController` mock harness in `tests/askOutLoud.test.ts`.
- **Track:** A (UI / Routing / State)
- **Attempt 1:** 2026-12-19, batch `20261219-micro-bench` — FAIL (fix-bug timed out at 40 min, 58 turns, no commit). The builder hand-built a reduced `dom` mock instead of copying the existing one, so `new VoiceDockController(...)` threw `Cannot read properties of undefined (reading 'addEventListener')` in `bindEvents()` on every run; it also imported `../helpers/repo.js` (wrong path). Card rewritten below (harness copy rule, work order, retry stop). WIP diff kept at `/data/agent-home/scratch/claude/20261219-micro-bench/ask-out-loud-hint-tests-wip.patch`. Queued for the next batch.
- **Attempt 2:** 2026-12-19, batch `20261219-micro-bench-2` — FAIL (timed out again at 40 min, 40 turns, no commit). The verbatim harness copy worked (by run 3 the tests failed on assertions, as intended), but copying the ~40-field `dom` literal into each test made every edit 2–11k tokens; one edit took 591 s. It never reached the 2-line production edit. WIP: `/data/agent-home/scratch/claude/20261219-micro-bench/ask-out-loud-hint-tests-wip-attempt2.patch`. Built directly by the big model (fd96018) with one shared fake-timer harness for the three tests.
- **Source:** Dry Run 1 (`/check-code 15491df..9388f87`) recorded in [`check-skills-followup/DESIGN.md`](../../shipped/check-skills-followup/DESIGN.md) §4–§5.

## Goal
Add unit tests for per-episode `shownHintChapters` hold-hint gating, remove the dead `VOICE_QA_STORAGE_KEYS.holdHintShown` key, and clear any active hold-hint bubble inside `VoiceDockController.resetTrip()`.

## Background & evidence (re-checked at `8374bfb` on 2026-12-19 after the split-hotties and quiz-shuffle changes — read each site once)
- **Must-Fix (missing unit tests):** Commits `15491df..9388f87` replaced `localStorage`-based hint suppression with `VoiceDockController.shownHintChapters` (`ts/voiceDock.ts:268`, `hasShownHoldHint`/`markHoldHintShown` at `ts/voiceDock.ts:916–922`, keyed by `this.hooks.getChapterKey()`, triggered from `syncVisibility()` (`ts/voiceDock.ts:405`) at `ts/voiceDock.ts:444–450`), but `tests/askOutLoud.test.ts` has no test for this gating.
- **Should-Fix 1 (dead key):** Confirmed via repo-wide grep outside `plans/` that nothing reads `VOICE_QA_STORAGE_KEYS.holdHintShown` (`ts/voiceDock.ts:12`); only three stale test/smoke lines reference it (grep `holdHintShown\|kameHoldHintShown` over `ts/` and `tests/` returns exactly these 4 lines):
  1. `ts/voiceDock.ts:8–13` (`VOICE_QA_STORAGE_KEYS.holdHintShown` at line `12`)
  2. `tests/askOutLoud.test.ts:333–337` (line `336` asserts `VOICE_QA_STORAGE_KEYS.holdHintShown`)
  3. `tests/askOutLoud.test.ts:880–883` (line `882` seeds `[VOICE_QA_STORAGE_KEYS.holdHintShown, 'true']`)
  4. `tests/ui/smoke.ui.ts:1150–1155` (line `1154` calls `window.localStorage.removeItem('deepforagers.kameHoldHintShown')`)
- **Should-Fix 2 (in-flight bubble leak on episode switch):** `VoiceDockController.resetTrip()` (`ts/voiceDock.ts:383–387`) resets `budget`, `shortTapTimes`, and calls `cancelActiveTurn()`, but never calls `this.hideHoldBubble()` (`ts/voiceDock.ts:940–948`, private; it also clears `hintTimer`). Switching mid-hint from episode A directly to an already-seen episode B leaves episode A's bubble visible over B for the rest of the 3 s timer. Add `this.hideHoldBubble();` inside `resetTrip()` without clearing `shownHintChapters`.

## Allowed files
1. `ts/voiceDock.ts` — remove `holdHintShown` (`line 12`); call `this.hideHoldBubble();` in `resetTrip()` (`lines 383–387`).
2. `tests/askOutLoud.test.ts` — remove stale `holdHintShown` references (`lines 336, 882`; update the test description at `line 334`); add the per-episode hint + `resetTrip()` + dead-key tests as new `it(...)` cases at the end of the `kame-hold-to-talk` describe block (it closes at `line 1507`; the `quiz-shuffle-voice-hygiene` block after it is not yours), reusing the `VoiceDockController` mock harness pattern from the big latch test (`lines 818–1154`: `dom` at `918`, controller at `961`, `getChapterKey` hook at `966` — make it read a mutable `let chapterKey`) with captured/mocked `setTimeout`/`clearTimeout` (clear all timers in `finally`).
3. `tests/ui/smoke.ui.ts` — remove dead `removeItem('deepforagers.kameHoldHintShown')` (`line 1154`).

## Failing test first
Write the new tests in `tests/askOutLoud.test.ts` **before** editing `ts/voiceDock.ts`, in this order: test 3 first (no harness), then tests 2 and 1.

**Harness rule (read first):** the `VoiceDockController` constructor calls `bindEvents()`, which reads ~40 `dom` fields. Do **not** write a new or reduced mock. In your new `it(...)`, copy the existing `makeEl`/`makeClassList` helpers (`function makeEl` at `line 834`) and the **entire** `dom` object literal (`line 918` to its closing `};`) verbatim, then change only `kameHoldHint` and the `getChapterKey` hook (`line 966`, make it `() => chapterKey` with `let chapterKey = 'episode:brinicle'`). If the constructor throws `Cannot read properties of undefined`, a `dom` field is missing: re-copy the literal, do not add fields one by one. Import `scanSources` from `./helpers/repo.js` (same folder as the test, not `../`).

1. **Per-episode gating (using mutable `chapterKey` hook):**
   - On `'episode:brinicle'` (even if `localStorage` contains `'deepforagers.kameHoldHintShown' = 'true'`), `kameHoldHint` unhides with `'Tap to chat · Hold to start talking'` and hides after the 3 s + 260 ms fade timers.
   - Calling `ctrl.syncVisibility()` again on `'episode:brinicle'` keeps `kameHoldHint` hidden (does not show twice in the same episode).
   - Switching `chapterKey` to `'episode:mantis_shrimp_strike'` and calling `ctrl.syncVisibility()` unhides `kameHoldHint` once for the new episode.
   - Switching back to `'episode:brinicle'` and calling `ctrl.syncVisibility()` keeps `kameHoldHint` hidden.
2. **`resetTrip()` clears an active bubble (fails on unfixed code):** while `kameHoldHint` is visible on `'episode:brinicle'`, call `ctrl.resetTrip()`; assert `kameHoldHint.classList.contains('hidden') === true`, pending `hintTimer` was cleared, and returning to `'episode:brinicle'` still does not re-show the hint (`shownHintChapters` preserved).
3. **Dead key removed (fails on unfixed code):** assert `'holdHintShown' in VOICE_QA_STORAGE_KEYS === false` and `scanSources('ts', 'holdHintShown')` (from `./helpers/repo.js`) returns `[]`.

Run `npm run build:tests 2>&1 | tail -30 && node --test dist-test/tests/askOutLoud.test.js 2>&1 | tail -30` on the unfixed `ts/voiceDock.ts` and confirm assertions (2) and (3) fail before making the production edit. Record that fail-first run in the summary.

## Acceptance
```bash
npm run build:tests 2>&1 | tail -30 && node --test dist-test/tests/askOutLoud.test.js 2>&1 | tail -30
npm run typecheck 2>&1 | tail -30 && npm test 2>&1 | tail -30
```
(`npm run build` is denied to the local agent; check-fixes runs it on the batch tip.)

## Out of scope
- Renaming `shownHintChapters` (Nice-to-have; leave as-is to avoid churn).
- Changing `KAME_HOLD_HINT_MS`, hint copy, latch timing, or `ts/app.ts` / `ts/ui/controllers.ts`.

## Stop-and-ask triggers
- Any file outside the 3 Allowed files references `holdHintShown` or `kameHoldHintShown`.
- Calling `this.hideHoldBubble()` in `resetTrip()` causes any existing `tests/askOutLoud.test.ts` case to fail.
- Any test leaves an uncancelled `setTimeout` hanging the Node test runner.
- The same new test fails with the same error on 3 runs in a row: stop, write the error and your last change under `## Builder notes`, leave the work uncommitted, and hand back.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-19 | 553 pass, 0 fail (Claude, batch worktree) |
| `/check-fixes 20261219-micro-bench` | FAIL (Attempt 1) | 2026-12-19 | fix-bug timed out (2400 s, 58 turns, 32k generated tokens); no commit; card rewritten and re-queued |
| `/check-fixes 20261219-micro-bench-2` | PASS (check-fixes fixed: big-model build after Attempt 2 timeout) | 2026-12-19 | Built fd96018; scope = 3 Allowed files; fail-first: resetTrip + dead-key tests failed on unfixed code, gating test passed; `npm run build && npm run typecheck && npm test` 553 pass |
| `/check-ui` | N/A — no visible change (batch marked visible: no; the hint only hides on resetTrip) | 2026-12-19 | `tests/ui/smoke.ui.ts` lost one dead `removeItem` line: not run here, covered by `npm run test:ui` at the merge gate |
