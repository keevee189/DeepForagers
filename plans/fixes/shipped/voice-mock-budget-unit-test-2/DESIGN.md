# Micro-Spec: Unit test that a two-turn voice conversation counts once (`voice-mock-budget-unit-test-2`)
- **Status:** Implemented (2026-12-21 — `/check-fixes 20261221-micro-night-1` PASS; approved 2026-12-21: "Spec approved"). Archived 2026-12-21, Vijay: "verified, archive the batch"
- **Suitability:** local-ok — one test in one file, shared harness exists
- **Track:** Test-only
- **Source:** `quiz-shuffle-voice-hygiene` `/check-code` 2026-12-19. Was `voice-mock-budget-unit-test`; renamed because `fix-bug` rule 2 refuses an id that already has a `fix(<id>)` commit (5d9a4ac, reverted in 8abb326).
- **Attempt 1:** 2026-12-20, batch `20261220-micro-calib` — FAIL in check-fixes: vacuous test. `?test=true` sets the limit to 1, which hid the double count, and the builder changed the expected `1/4` to `1/1`. This is the second and last local attempt.

## Goal
Add a unit test proving `VoiceDockController` counts a two-turn mock conversation as 1 question.

## Budget
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `tests/ask-out-loud-budget.test.ts` |
| Read | `tests/ask-out-loud-budget.test.ts:1-30, 150-208`; `tests/helpers/voiceDockHarness.ts:166-200`; `ts/voiceDock.ts:305-332` |
| Write | ~35 lines |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence
`ts/voiceDock.ts:314` (`onTurnComplete`) counts only when `!this.conversationBudgetRecorded`. The mock client (`startMockHandsFree`, `ts/liveVoiceClient.ts:415`) completes two turns per conversation. No controller-level test covers this.

Checked facts (proven in a scratch copy, 2026-12-21):
- The mock turns run on `globalThis.setTimeout`, so the harness's own `advance()` does **not** drive them. Use `t.mock.timers`.
- `beginHandsFree('dock')`, `budget` and `testLimitOverride` are private: reach them with one `ctrl as unknown as { … }` cast.

## Allowed files
- `tests/ask-out-loud-budget.test.ts`

## Failing test first
Append one `describe` with one async `it(…, async (t) => …)`:
1. `t.mock.timers.enable({ apis: ['setTimeout'] })` **before** creating the harness.
2. `await withVoiceDockHarness(options, async ({ ctrl, dom }) => …)` imported from `./helpers/voiceDockHarness.js`, with options `search: '?test=true&mockVoice=1'`, `fakeTimers: false`, and `hooks.onRecordQa` adding 1 to a `turns` counter.
3. Set `testLimitOverride = 4`, then `await beginHandsFree('dock')`.
4. Tick one step at a time: `for (const ms of [450, 300, 500, 1500, 450, 300, 500]) t.mock.timers.tick(ms);`
5. Call `ctrl.syncVisibility()`, then assert `turns === 2`, `budget.getCount('episode:brinicle') === 1`, and `dom.kameVoiceCount.textContent === '1/4'`.

Do not change expected values to match what you see.

**Mutation check (this replaces the failing run; record it in your summary):** delete ` && !this.conversationBudgetRecorded` at `ts/voiceDock.ts:314`, run the test, confirm it **fails** with actual 2, expected 1. Restore the line; `git diff ts/` must be empty before you commit.

## Acceptance
- `npm run test:one -- dist-test/tests/ask-out-loud-budget.test.js`
- `npm run typecheck && npm test` (`npm run build` is denied to the local agent; `/check-fixes` runs it on the batch tip)

## Out of scope
- Any lasting change under `ts/` or `tests/helpers/`; the other tests in the file.

## Stop-and-ask triggers
- Any of the three values differs from step 5 on the unchanged code.
- The same test fails with the same error on 3 runs: stop, write `## Builder notes`, hand back.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm test` | PASS | 2026-12-21 | typecheck green; 583 pass, 0 fail (build denied per rule B) |
| `/check-fixes 20261221-micro-night-1` | PASS | 2026-12-21 | Reviewed ae84301; without the guard the test fails with actual 2, expected 1; deferred: none |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-21 | |
