# Micro-Spec: Clear `#voice-off-card` on cancel or trip reset (`voice-off-card-clear-on-cancel`)
- **Status:** Implemented (2026-12-24), built and reviewed in [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md)
- **Suitability:** local-ok — small cleanup helper in `VoiceDockController` plus one harness test
- **Track:** A (UI / Routing / State)
- **Source:** `/check-feature plans/features/shipped/story-panel-toggle` (2026-12-21, Should-Fix #3)
- **Player impact:** looks wrong · unusual steps · clears itself · everyone
- **Attached to:** `quick-fixes-20261224`

## Goal
Clear the 3 s `#voice-off-card` reminder and its timer in `VoiceDockController` whenever `cancelActiveTurn()` or `resetTrip()` runs.

## Budget
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `ts/voiceDock.ts`, `tests/story-panel-toggle.test.ts` |
| Read | `ts/voiceDock.ts:387-409, 624-634`; `tests/story-panel-toggle.test.ts:250-269` |
| Write | ~25 lines |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence
`showVoiceOffCard()` (`ts/voiceDock.ts:625-632`) adds `is-visible` to `this.dom.voiceOffCard` and sets `this.voiceOffTimer` for `3000 ms`, but neither `cancelActiveTurn()` (`ts/voiceDock.ts:396-408`) nor `resetTrip()` (`ts/voiceDock.ts:388-393`) cancels it. Returning to the Atlas or switching experiences right after pressing `Shift+K` with voice locked leaves the reminder card floating for up to `3 s`.

Add a private helper in `VoiceDockController`:
```ts
private hideVoiceOffCard(): void {
  if (this.voiceOffTimer !== null) {
    window.clearTimeout(this.voiceOffTimer);
    this.voiceOffTimer = null;
  }
  this.dom.voiceOffCard.classList.remove('is-visible');
}
```
Call `this.hideVoiceOffCard()` from `cancelActiveTurn()` (which `resetTrip()` already calls).

## Allowed files
- `ts/voiceDock.ts`
- `tests/story-panel-toggle.test.ts`

## Failing test first
In `tests/story-panel-toggle.test.ts`, inside `describe('Shift+K: talk to Kame', ...)`, add an `it(...)` using `withVoiceDockHarness({ initialStorage: [] })` that presses `Shift+K` (confirming `dom.voiceOffCard.classList.contains('is-visible') === true`), calls `ctrl.cancelActiveTurn()`, and asserts `is-visible` is `false` immediately and remains `false` after `advance(3000)`. Run it on current code and confirm it fails.

## Acceptance
- `npm run test:one -- dist-test/tests/story-panel-toggle.test.js`
- `npm run typecheck && npm test` (`npm run build` is denied to the local agent; `/check-fixes` runs it on the batch tip)

## Out of scope
- Changing `isActive()` or `Escape` key precedence in `ts/app/keyboard.ts`.
- Cinema Mode wiring in `ts/app/settings.ts`.

## Stop-and-ask triggers
- `resetTrip()` no longer calls `cancelActiveTurn()`.
- The same test fails with the same error on 3 runs: stop, write `## Builder notes`, hand back.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 680 of 680, as part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md) |
| `/check-code 20261223` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 54fe401 |
| `/check-ui plans/fixes/quick-fixes-20261224 20261223 http://localhost:8124` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 0cd5a8c |
