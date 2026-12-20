# Micro-Spec: Direct unit test for VoiceDockController budget=1 on 2-turn mock (`voice-mock-budget-unit-test`)
- **Status:** Approved *(2026-12-20 — Vijay: "lets run them all"; dispatched as the deliberate hard case of batch `20261220-micro-calib`)*
- **Suitability:** local-ok — single unit test in `tests/askOutLoud.test.ts`
- **Track:** Test-only
- **Source:** `quiz-shuffle-voice-hygiene` `/check-code` 2026-12-19
- **Attempt 1:** 2026-12-20, batch `20261220-micro-calib` — FAIL in check-fixes (local run reported CLEAN in 1,449 s). The test was vacuous: with the `&& !this.conversationBudgetRecorded` guard (`ts/voiceDock.ts:314`) removed it still passed. `?test=true` sets `testLimitOverride = 1` (`:296`), so after the first answer the budget is at its limit and the second turn never counts; the builder then changed the card's `1/4` to `1/1` to match. It also restored `window` from a property descriptor as if it were a value. Reverted (8abb326); local work in 5d9a4ac. Card rewritten below.

## Goal
Add a direct unit test asserting that `VoiceDockController` counts a two-turn `?mockVoice=1` conversation as **1** against the chapter budget.

## Background & evidence
In `ts/voiceDock.ts` (`conversationBudgetRecorded`), the budget is incremented once per hands-free conversation even when `LiveVoiceClient.startMockHandsFree()` emits two `onTurnComplete` callbacks. `tests/askOutLoud.test.ts` currently verifies the two-turn mock loop on `LiveVoiceClient` directly, and `VoiceDockController`'s `1/1` badge was verified live in `/check-ui` T3, leaving the controller-level invariant without a dedicated unit test.

## Allowed files
- `tests/askOutLoud.test.ts`

## Failing test first
Add a fake-timer unit test instantiating `VoiceDockController` with `?test=true&mockVoice=1` (mock voice needs both), then **set `(ctrl as any).testLimitOverride = 4`** before starting, so the limit cannot hide a double count. Drive both mock turns to completion and assert:
1. both turns completed: count `onRecordQa` / `onRecordChatQa` hook calls (expect 2);
2. `budget.getCount(chapterKey) === 1`;
3. after `ctrl.syncVisibility()`, the voice badge reads `1/4`. Do not change these expected values to match what you see: if they differ, that is a stop-and-ask trigger.

**Mutation check (required, record it in your summary):** temporarily delete `&& !this.conversationBudgetRecorded` at `ts/voiceDock.ts:314`, rebuild tests, confirm your test **fails** with a count of 2, then restore the line exactly (`git diff ts/` must be empty before you commit).

Harness: copy `makeClassList` / `makeEl` / `makeDom` from the `per-episode hold hint (ask-out-loud-hint-tests)` describe block (search for that name) rather than writing a new mock; save and restore `globalThis.window` by value (`const prevWindow = (globalThis as Record<string, unknown>).window`).

## Acceptance
- `npm run build:tests && node --test dist-test/tests/askOutLoud.test.js`
- `npm run typecheck && npm test` (`npm run build` is denied to the local agent; check-fixes runs it)

## Out of scope
- Any production code changes to `ts/voiceDock.ts` or `ts/liveVoiceClient.ts`.

## Stop-and-ask triggers
- If the test reveals `conversationBudgetRecorded` increments more than once per conversation, stop and report before editing production code.
- Only one turn completes, or the badge is not `1/4`: stop and write `## Builder notes`; do not adjust the expected values.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-fixes <batch>` (or `/check-code <base-branch> plans/fixes/micro/voice-mock-budget-unit-test` if built by a big model) | | | Reviewed sha; verdict; deferred |
| `/check-ui` | | | `N/A — nothing shipped changed` |
