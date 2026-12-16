# Micro-Spec: Ask Out Loud Per-Episode Hint Tests, Dead Key Removal & `resetTrip()` Cleanup (`ask-out-loud-hint-tests`)
- **Status:** Approved — Vijay, 2026-12-16: *"approve ask-out-loud-hint-tests"*
- **Suitability:** local-ok — 2-line production edit in `ts/voiceDock.ts`, 1-line dead-key cleanup in `tests/ui/smoke.ui.ts`, and unit tests reusing the existing `VoiceDockController` mock harness in `tests/askOutLoud.test.ts`.
- **Track:** A (UI / Routing / State)
- **Source:** Dry Run 1 (`/check-code 15491df..9388f87`) recorded in [`check-skills-followup/DESIGN.md`](../../shipped/check-skills-followup/DESIGN.md) §4–§5.

## Goal
Add unit tests for per-episode `shownHintChapters` hold-hint gating, remove the dead `VOICE_QA_STORAGE_KEYS.holdHintShown` key, and clear any active hold-hint bubble inside `VoiceDockController.resetTrip()`.

## Background & evidence (checked at `2774d02` — read each site once)
- **Must-Fix (missing unit tests):** Commits `15491df..9388f87` replaced `localStorage`-based hint suppression with `VoiceDockController.shownHintChapters` (`ts/voiceDock.ts:260`, `hasShownHoldHint`/`markHoldHintShown` at `ts/voiceDock.ts:863–869`, triggered from `syncVisibility()` at `ts/voiceDock.ts:416–425`), but `tests/askOutLoud.test.ts` has no test for this gating.
- **Should-Fix 1 (dead key):** Confirmed via repo-wide grep outside `plans/` that nothing reads `VOICE_QA_STORAGE_KEYS.holdHintShown` (`ts/voiceDock.ts:12`); only three stale test/smoke lines reference it:
  1. `ts/voiceDock.ts:8–13` (`VOICE_QA_STORAGE_KEYS.holdHintShown` at line `12`)
  2. `tests/askOutLoud.test.ts:325–329` (line `328` asserts `VOICE_QA_STORAGE_KEYS.holdHintShown`)
  3. `tests/askOutLoud.test.ts:871–874` (line `873` seeds `[VOICE_QA_STORAGE_KEYS.holdHintShown, 'true']`)
  4. `tests/ui/smoke.ui.ts:1109–1113` (line `1112` calls `window.localStorage.removeItem('deepforagers.kameHoldHintShown')`)
- **Should-Fix 2 (in-flight bubble leak on episode switch):** `VoiceDockController.resetTrip()` (`ts/voiceDock.ts:364–368`) resets `budget`, `shortTapTimes`, and calls `cancelActiveTurn()`, but never calls `this.hideHoldBubble()` (`ts/voiceDock.ts:887–895`). Switching mid-hint from episode A directly to an already-seen episode B leaves episode A's bubble visible over B for the rest of the 3 s timer. Add `this.hideHoldBubble();` inside `resetTrip()` without clearing `shownHintChapters`.

## Allowed files
1. `ts/voiceDock.ts` — remove `holdHintShown` (`line 12`); call `this.hideHoldBubble();` in `resetTrip()` (`lines 364–368`).
2. `tests/askOutLoud.test.ts` — remove stale `holdHintShown` references (`lines 328, 873`; update test description at `line 325`); add per-episode hint + `resetTrip()` + dead-key tests near the end of the file (`lines 1221–1239`), reusing the `VoiceDockController` mock harness pattern (`lines 835–970`) with captured/mocked `setTimeout`/`clearTimeout` (clear all timers in `finally`).
3. `tests/ui/smoke.ui.ts` — remove dead `removeItem('deepforagers.kameHoldHintShown')` (`line 1112`).

## Failing test first
Write the new tests in `tests/askOutLoud.test.ts` **before** editing `ts/voiceDock.ts`:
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
npm run typecheck 2>&1 | tail -30 && npm run build 2>&1 | tail -30 && npm test 2>&1 | tail -30
```

## Out of scope
- Renaming `shownHintChapters` (Nice-to-have; leave as-is to avoid churn).
- Changing `KAME_HOLD_HINT_MS`, hint copy, latch timing, or `ts/app.ts` / `ts/ui/controllers.ts`.

## Stop-and-ask triggers
- Any file outside the 3 Allowed files references `holdHintShown` or `kameHoldHintShown`.
- Calling `this.hideHoldBubble()` in `resetTrip()` causes any existing `tests/askOutLoud.test.ts` case to fail.
- Any test leaves an uncancelled `setTimeout` hanging the Node test runner.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-code 20261216 plans/fixes/micro/ask-out-loud-hint-tests` | | | Reviewed sha; verdict; deferred |
| `/check-ui plans/fixes/micro/ask-out-loud-hint-tests 20261216 <url>` | | | |
