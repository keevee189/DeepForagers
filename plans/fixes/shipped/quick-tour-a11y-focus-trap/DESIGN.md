# Micro-Spec: Quick Tour modal focus trap (`quick-tour-a11y-focus-trap`)
- **Status:** Implemented (2026-12-24), built and reviewed in [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md)
- **Suitability:** needs bigger model — testing Tab order needs a DOM mock with no shared helper in `tests/helpers/` yet
- **Track:** A (UI / Routing / State)
- **Source:** `plans/features/shipped/quick-tour/DESIGN.md` `/check-code` 2026-12-20 (Should-Fix #4). The stage half (#3) moved to `quick-tour-stage-keyboard` on 2026-12-21; land that first, since it adds a Tab stop
- **Player impact:** blocked · using a feature · stays · some players
- **Attached to:** `quick-fixes-20261224`

## Goal
Keep `Tab` / `Shift+Tab` focus inside `#quick-tour-modal` while it is open.

## Background & evidence
- `ts/ui/quickTourModal.ts:412-446` — tabbing past the final footer button moves focus behind the modal backdrop onto hidden Atlas/app controls (unlike `cycleReelPromptFocus`).

## Allowed files
- `ts/ui/quickTourModal.ts`
- `tests/quick-tour.test.ts`

## Failing test first
Verify `Tab` from the last control wraps to the first, and `Shift+Tab` from the first wraps to the last, inside `#quick-tour-modal`.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 680 of 680, as part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md) |
| `/check-code 20261223` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 54fe401 |
| `/check-ui plans/fixes/quick-fixes-20261224 20261223 http://localhost:8124` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 0cd5a8c |
