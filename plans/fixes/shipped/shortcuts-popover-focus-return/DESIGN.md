# Fix Spec: Return focus to view button after closing `?` popover with `A`/`D`/`I` (`shortcuts-popover-focus-return`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-27 | `--qualify S`: *"0k 14,23,24"* (clear-cut fix) |
| 2a — Build & Polish | Done | 2026-12-28 | Trigger: `bug-run --ready` |
| 2b — Checkpoint & Review | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Merged into `20261228-feature` via `20261228-bugs-1` (`63ed0a1`) |
| Archived | Archived | 2026-12-28 | `plans/fixes/shipped/shortcuts-popover-focus-return/` |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `20261226-atlas-view-shortcuts` F2
- **Player impact:** `blocked · using a feature · stays · some players`
- **Size:** `S · check :popover-open in switchLandingView in keyboard.ts`
- **Branch:** `daily_feature`
- **Prepared:** `437ecda`

## 1. Problem & Root Cause
On the landing page, pressing `A`/`D`/`I` while focus is on `#btn-close-shortcuts` inside the `?` shortcuts popover drops focus to `document.body` instead of moving focus to `#btn-view-*`. In `ts/app/keyboard.ts:70,75-78`, `switchLandingView` checks `active.closest('.hidden')`, which does not detect a closed native popover (`:popover-open`).

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-27, --qualify): Check native `:popover-open` alongside `.closest('.hidden')` in `ts/app/keyboard.ts:75-78` so closing `?` with `A`/`D`/`I` moves focus to the matching `#btn-view-*` button (*"0k 14,23,24"*). The approval covers only this.

- `ts/app/keyboard.ts`: update the hidden-focus check in `switchLandingView` so a previously focused element inside a now-closed popover triggers focus return to `#btn-view-*`.

## What this change can break
- **Stories:** none
- **Elsewhere:** landing page keyboard focus handling (`A`/`D`/`I`)
- **Sound and smoothness:** no

## Must-run tests
- `tests/` (keyboard focus test): verify focus moves to `#btn-view-depth` after closing the `?` popover with `D` while focus was on `#btn-close-shortcuts`.
- `1280×800` · `/?test=true` · open `?`, tab to close button, press `D`: focus lands on `#btn-view-depth`.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** N/A — focus check only.
- [x] **Idempotency & Re-Entry:** unchanged when already on the target view.
- [x] **History & Focus Hygiene:** moves focus out of newly closed native popover to the view button.
- [x] **Panel-Swap Consistency:** N/A.

### Track B — Visual, Simulation & Standards Retrofit
N/A — focus hygiene only.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-28 | 860/860 tests pass (incl. `tests/view-shortcuts.test.ts`) |
| Live browser check (`1280×800`) | PASS | 2026-12-28 | Antigravity server `:44121`; desktop `1280×800`, phone `390×844`, landscape `844×390` + `viewShortcutsContract` |
| Local checkpoint commit (`fix(shortcuts-popover-focus-return): implemented`) | Complete | 2026-12-28 | `a221a21` (merged `63ed0a1`) |
| `/check-code <base-branch> plans/fixes/shortcuts-popover-focus-return` | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Merged into `20261228-feature` via `20261228-bugs-1` |
| `/check-ui plans/fixes/shortcuts-popover-focus-return <base-branch> <url>` | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Merged into `20261228-feature` via `20261228-bugs-1` |
