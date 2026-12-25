# Micro-Spec: Guard `isStoryPanelOff` on landscape phones (`story-panel-off-landscape-guard`)
- **Status:** Implemented (2026-12-24, solved by `phone-view`; Vijay: "Yes, archive it")
- **Suitability:** local-ok — one-line guard in `VoiceDockController` plus one unit test
- **Track:** A (UI / Routing / State)
- **Source:** `/check-feature plans/features/shipped/story-panel-toggle` (2026-12-21, Should-Fix #1 & #4)
- **Player impact:** no visible effect · unusual steps · stays · some players
- **Attached to:** `phone-view`

## Goal
Make `VoiceDockController` treat `isStoryPanelOff` as false on landscape phones, matching `HudController._isStoryPanelHidden()`.

## Budget
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `ts/voiceDock.ts`, `tests/story-panel-toggle.test.ts` |
| Read | `ts/voiceDock.ts:960-975, 1038-1060, 1240-1258`; `tests/story-panel-toggle.test.ts:140-190` |
| Write | ~25 lines |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence
`ts/app.ts:507` passes `isStoryPanelOff: () => this.dom.appRoot.classList.contains('story-panel-off')`, which returns `true` on landscape phones (`isLandscapePhone()`) whenever the saved setting is off. `showStopHint()` (`ts/voiceDock.ts:966`) already checks `!isLandscapePhone(window.innerWidth, window.innerHeight)`, whereas `syncStoryPanel()` (`ts/voiceDock.ts:1041`), `lockStoryCardHeight()` (`ts/voiceDock.ts:1045`), and two-line answer scroll (`ts/voiceDock.ts:1253`) do not.

Add a private helper in `VoiceDockController`:
```ts
private isStoryPanelHidden(): boolean {
  return Boolean(this.hooks.isStoryPanelOff?.()) && !isLandscapePhone(window.innerWidth, window.innerHeight);
}
```
and call `this.isStoryPanelHidden()` in all four call sites (`showStopHint()`, `syncStoryPanel()`, `lockStoryCardHeight()`, and `renderState()`).

## Allowed files
- `ts/voiceDock.ts`
- `tests/story-panel-toggle.test.ts`

## Failing test first
In `tests/story-panel-toggle.test.ts`, inside `describe('Story Panel off: two-line answer', ...)`, add an `it(...)` that calls `setViewport(844, 390)` and asserts `scrollTopWhileAnswering(true)` equals `0` (landscape phone keeps its single-line horizontal layout even when `storyPanel` is saved off). Run it before editing `ts/voiceDock.ts` and confirm it fails (`120 !== 0`).

## Acceptance
- `npm run test:one -- dist-test/tests/story-panel-toggle.test.js`
- `npm run typecheck && npm test` (`npm run build` is denied to the local agent; `/check-fixes` runs it on the batch tip)
- Confirm `this.isStoryPanelHidden()` is called at all 4 sites in `ts/voiceDock.ts`.

## Out of scope
- `ts/app.ts`, CSS files, and `tests/ui/storyPanelContract.ts`.

## Stop-and-ask triggers
- `isLandscapePhone` is not imported in `ts/voiceDock.ts` (currently imported at line 6).
- The same test fails with the same error on 3 runs: stop, write `## Builder notes`, hand back.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 762 of 762, browser suite 62 of 62, with `phone-view` |
| `/check-code 20261223 plans/features/phone-view` | PASS | 2026-12-24 | Reviewed 94de14a, fixes verified at 8f4b8de; solved by phone-view |
| `/check-ui plans/features/phone-view 20261223 http://localhost:8124` | PASS | 2026-12-24 | Reviewed 09f166a, fixes verified at 8f4b8de; solved by phone-view; nothing left to see: sideways phones have no Story Panel any more |
