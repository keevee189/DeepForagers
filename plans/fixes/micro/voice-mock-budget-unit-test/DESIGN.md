# Micro-Spec: Direct unit test for VoiceDockController budget=1 on 2-turn mock (`voice-mock-budget-unit-test`)
- **Status:** Approved *(2026-12-20 — Vijay: "lets run them all"; dispatched as the deliberate hard case of batch `20261220-micro-calib`)*
- **Suitability:** local-ok — single unit test in `tests/askOutLoud.test.ts`
- **Track:** Test-only
- **Source:** `quiz-shuffle-voice-hygiene` `/check-code` 2026-12-19

## Goal
Add a direct unit test asserting that `VoiceDockController` counts a two-turn `?mockVoice=1` conversation as **1** against the chapter budget.

## Background & evidence
In `ts/voiceDock.ts` (`conversationBudgetRecorded`), the budget is incremented once per hands-free conversation even when `LiveVoiceClient.startMockHandsFree()` emits two `onTurnComplete` callbacks. `tests/askOutLoud.test.ts` currently verifies the two-turn mock loop on `LiveVoiceClient` directly, and `VoiceDockController`'s `1/1` badge was verified live in `/check-ui` T3, leaving the controller-level invariant without a dedicated unit test.

## Allowed files
- `tests/askOutLoud.test.ts`

## Failing test first
Add a fake-timer unit test instantiating `VoiceDockController` with `mockVoice=1`, driving both mock turns to completion, and asserting `budget.getCount(chapterKey) === 1` (and the voice badge reads `1/4`).

## Acceptance
- `npm run build:tests && node --test dist-test/tests/askOutLoud.test.js`
- `npm run typecheck && npm test` (`npm run build` is denied to the local agent; check-fixes runs it)

## Out of scope
- Any production code changes to `ts/voiceDock.ts` or `ts/liveVoiceClient.ts`.

## Stop-and-ask triggers
- If the test reveals `conversationBudgetRecorded` increments more than once per conversation, stop and report before editing production code.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (567 pass, 0 fail) | 2026-12-20 | |
| `/check-fixes <batch>` (or `/check-code <base-branch> plans/fixes/micro/voice-mock-budget-unit-test` if built by a big model) | | | Reviewed sha; verdict; deferred |
| `/check-ui` | | | `N/A — nothing shipped changed` |
