# Micro-Spec: Remove Redundant `dialog[open]` Frame Query (`hud-panels-frame-dialog-query`)
- **Status:** Abandoned — 2026-12-24, Vijay: *"your recommendations work"*. The extra check costs almost nothing and catches a new dialog somebody forgot to add.
- **Suitability:** local-ok — one-line removal in `ts/app.ts`
- **Track:** A (UI / Routing / State)
- **Source:** `plans/features/shipped/hud-shrink-panels/DESIGN.md` `/check-code 2026-12-21`
- **Player impact:** not a bug

## Goal
Remove the redundant `Boolean(document.querySelector('dialog[open]'))` DOM query from the 60 Hz frame loop in `ts/app.ts`.

## Budget (required for local-ok)
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `ts/app.ts`, `tests/hud-panels.test.ts` |
| Read | `ts/app.ts:2108-2125`; `tests/hud-panels.test.ts:1-40` |
| Write | ~12 lines |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence
In `ts/app.ts:2117` (`_loop`), the `held` expression checks `this._isSettingsOpen() || this._isShortcutsOpen() || this._isCompleteOpen() || this.quickTour.isOpen() || Boolean(document.querySelector('dialog[open]'))`. All three `<dialog>` elements in `index.html` (`#settings-popover`, `#shortcuts-popover`, `#complete-overlay`) are already covered by those explicit helpers, so `querySelector` runs redundantly every frame even after `countdownActive === false`.

## Allowed files
- `ts/app.ts`
- `tests/hud-panels.test.ts`

## Failing test first
Add a source-scan assertion in `tests/hud-panels.test.ts` checking `ts/app.ts` does not call `document.querySelector('dialog[open]')` inside `_loop`.

## Acceptance
- `npm run test:one -- dist-test/tests/hud-panels.test.js`
- `npm run typecheck && npm test`

## Out of scope
Do not modify `stepHudPanelsDom` or any other loop logic.

## Stop-and-ask triggers
If a new `<dialog>` exists in `index.html` that is not covered by `_isSettingsOpen()`, `_isShortcutsOpen()`, or `_isCompleteOpen()`, stop and note it in `## Builder notes`.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-fixes <batch>` | | | |
| `/check-ui` | | | |
