# Fix Spec: Guard `V` shortcut when Ocean Passport is open (`passport-blocks-highlights-key`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-28 | Vijay: *"Approve bug 5"* (`bug-run --prepare 5`: the one-line guard in `keyboard.ts`, `proof.txt` and the must-run tests) |
| 2a — Build & Polish | Implemented | 2026-12-28 | `bug-run` (`20261228-bugs-2`) |
| 2b — Checkpoint & Review | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Commit (`fix(passport-blocks-highlights-key): implemented`): `9f9a4687` |
| Archived | Implemented | 2026-12-28 | Moved to `plans/fixes/shipped/passport-blocks-highlights-key/` |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `20261226-atlas-view-shortcuts` F1
- **Player impact:** `looks wrong · using a feature · stays · some players`
- **Size:** `S · guard V key when Passport open in keyboard.ts`
- **Branch:** `daily_feature`
- **Prepared:** 2026-12-28, claude, at `150ffe1f`
- **Suggestion:** approve, one line in one file, with a failing unit proof
- **Proof:** unit test (`tests/exhaustive/passport-blocks-highlights-key.test.ts`), fails at `150ffe1f`: *"v with the Passport open"*, the app was asked for `['highlights']`, expected `[]`. The same file's second test (`V` with the Passport closed) passes today and must stay green

![Highlights play behind the open Ocean Field Passport](shots/passport-blocks-highlights-key-desktop.webp)
*1280×800 · `/?test=true` · press `P`, then `V` · `437ecda` · 2026-12-27 (seen again at `150ffe1f`, 0.5 s after `V`: the address gets `reel=1`)*

## 1. Problem & Root Cause
On the landing page, pressing `V` while the Ocean Field Passport is open starts Episode Highlights behind it. The Passport stays on top, and one `Esc` ends only the Highlights, not the Passport.

`handleGlobalKeyDown()` in `ts/app/keyboard.ts` first gives each key to `host.passportWiring.handleGlobalKey(e, true)`. With the Passport open, `PassportModalController.handleKeyDown()` (`ts/ui/passportModal.ts:132`) takes only `Esc`, `Q` and, on the stamps tab, the left and right arrows; every other key goes on. The landing branch for `'v'` (`ts/app/keyboard.ts`, lines 204–206) then calls `host.startScreensaver()` without asking whether the Passport is open. `switchLandingView()` (line 67), used by `A`/`D`/`I`, does ask.

## 2. Proposed Fix & Files Touched
- `ts/app/keyboard.ts`, `handleGlobalKeyDown()`, landing branch `e.key.toLowerCase() === 'v'` (line 204): as the first line inside it, before `e.preventDefault()`, add `if (host.passportWiring.passportModal.isOpen()) return;`. This is the same check as in `switchLandingView()`.

**Decided** (2026-12-27, `--qualify`): guard `V` like `A`/`D`/`I` (*"0k 14,23,24"*).

**Out of scope:** `/`, `?` and the arrow keys, which also reach the Atlas behind the Passport (`plans/fixes/findings/20261228-prepare/findings.md` F1 for `/` and the arrows); the Highlights button; `ts/ui/passportModal.ts` and `startScreensaver()`.

**Same file:** `shortcuts-popover-focus-return` changes `switchLandingView()` in `ts/app/keyboard.ts`, other lines. Either order works.

## What this change can break
- **Stories:** none
- **Elsewhere:** landing page keyboard shortcuts: `V` with the Passport closed, also after it was opened and closed, must still start Highlights
- **Sound and smoothness:** no

## Must-run tests
- `npm run test:exhaustive -- tests/exhaustive/passport-blocks-highlights-key.test.ts` (from `proof.txt`): `v` and `V` do nothing with the Passport open, and start Highlights with it closed.
- `tests/view-shortcuts.test.ts` (part of `npm test`): `A`/`D`/`I` are unchanged.
- Live at `1280×800` · `/?test=true`: press `P`, then `V`: the Passport stays, no Highlights behind it, no `reel=1` in the address. Then `Esc` (the Passport closes) and `V`: Highlights start.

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
| `npm run typecheck && npm run build && npm test` | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Run before `do merge --tested` |
| `npm run test:exhaustive -- tests/exhaustive/passport-blocks-highlights-key.test.ts` | PASS | 2026-12-28 | Passed in `bug-run` (`9f9a4687`) |
| Live browser check (`1280×800`) | PASS | 2026-12-28 | `desktop-004s.jpg`, `phone-004s.jpg`, `landscape-004s.jpg` |
| Local checkpoint commit (`fix(passport-blocks-highlights-key): implemented`) | Done | 2026-12-28 | `9f9a4687` |
| `/check-code <base-branch> plans/fixes/passport-blocks-highlights-key` | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Checked by `/check-daily` with all fixes of the day |
| `/check-ui plans/fixes/passport-blocks-highlights-key <base-branch> <url>` | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Checked by `/check-daily` with all fixes of the day |

## Decision Log
- 2026-12-28 · Approved the one-line Passport check for `V` in `ts/app/keyboard.ts`, `proof.txt` and the must-run tests · Vijay: *"Approve bug 5"*
