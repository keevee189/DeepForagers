# Fix Spec: Guard `V` shortcut when Ocean Passport is open (`passport-blocks-highlights-key`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-27 | `--qualify S`: *"0k 14,23,24"* (clear-cut fix) |
| 2a — Build & Polish | Pending | | Trigger: `bug-run --ready` |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(passport-blocks-highlights-key): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `20261226-atlas-view-shortcuts` F1
- **Player impact:** `looks wrong · using a feature · stays · some players`
- **Size:** `S · guard V key when Passport open in keyboard.ts`
- **Branch:** `daily_feature`
- **Prepared:** `437ecda`

![Highlights play behind the open Ocean Field Passport](shots/passport-blocks-highlights-key-desktop.webp)
*1280×800 · `/?test=true` · press `P`, then `V` · `437ecda` · 2026-12-27*

## 1. Problem & Root Cause
On the landing page, pressing `V` while the Ocean Field Passport modal is open starts Episode Highlights behind the open Passport. In `ts/app/keyboard.ts:204`, the `'v'` key handler calls `host.startScreensaver()` without checking `host.passportWiring.passportModal.isOpen()` (unlike `switchLandingView` at line 67).

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-27, --qualify): Guard the `V` shortcut in `ts/app/keyboard.ts:204` with `host.passportWiring.passportModal.isOpen()`, matching `A`/`D`/`I` (*"0k 14,23,24"*). The approval covers only this.

- `ts/app/keyboard.ts`: ignore `'v'` when `host.passportWiring.passportModal.isOpen()` is true.

## What this change can break
- **Stories:** none
- **Elsewhere:** landing page keyboard shortcuts (`V` when Passport is closed must still start Highlights)
- **Sound and smoothness:** no

## Must-run tests
- `tests/` (keyboard shortcut test): pressing `V` while `passportModal.isOpen()` is true does not call `startScreensaver()`; pressing `V` when closed still calls it.
- `1280×800` · `/?test=true` · press `P`, then `V`: Highlights do not start behind the Passport.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** N/A — boolean modal guard.
- [x] **Idempotency & Re-Entry:** leaves Passport modal untouched.
- [x] **History & Focus Hygiene:** avoids starting screensaver underneath modal.
- [x] **Panel-Swap Consistency:** matches `A`/`D`/`I` guard.

### Track B — Visual, Simulation & Standards Retrofit
N/A — keyboard guard only.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800`) | | | |
| Local checkpoint commit (`fix(passport-blocks-highlights-key): implemented`) | | | |
| `/check-code <base-branch> plans/fixes/passport-blocks-highlights-key` | | | |
| `/check-ui plans/fixes/passport-blocks-highlights-key <base-branch> <url>` | | | |
