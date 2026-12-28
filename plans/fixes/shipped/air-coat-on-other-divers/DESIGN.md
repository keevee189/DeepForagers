# Fix Spec: "Air coat: sealed" shows for animals that have none (`air-coat-on-other-divers`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-27 | *"Yes, both"*, *"Yes, write them"* (`bug-run --qualify`) |
| 2a — Build & Polish | Complete | 2026-12-27 | Implemented in `bug-run` (`20261227-bugs-2`) |
| 2b — Checkpoint & Review | PASS (2026-12-27, plans/code_reviews/20261227_fixes_check/report.md) | 2026-12-27 | Commit `a85db54` |
| Archived | Archived | 2026-12-27 | `plans/fixes/shipped/air-coat-on-other-divers/` (`20261227-bugs-2`) |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `20261226-wrap` F1
- **Player impact:** blocked · on opening · stays · some players
- **Size:** S · one missing style rule
- **Prepared:** 2026-12-27, claude, at fa9759e

![The turtle's panel shows Air coat: sealed](shots/air-coat-on-other-divers-desktop.webp)
*`1280×800` · `/?diver=leatherback` · 2 s, first 5 s or with the panel open · picture from the finding, seen again at `fa9759e`, 2026-12-27*

## 1. Problem & Root Cause
The row "Air coat: sealed" in the big vitals panel belongs to the Emperor Penguin only, but shows for the other dives too. Seen again on the turtle, 2026-12-27.
- Cause: `ts/ui/controllers/hud.ts:965` gives the row the class `hidden` correctly, but `.vital-row` has `display: flex` and there is no rule for `.vital-row.hidden` (`styles/03-hud-globe.css:215`).

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-27, --qualify): the row shows only for the penguin. Vijay: *"Yes, both"*, *"Yes, write them"*. The approval covers only this.

- Add `.vital-row.hidden { display: none; }`, right after `.vital-row`.
- Files: `styles/03-hud-globe.css`.

## What this change can break
- **Stories:** none
- **Elsewhere:** the big vitals panel in all eight dives
- **Sound and smoothness:** no, only place, order or visibility of something already drawn

## Must-run tests
- `tests/vitals-air-coat.test.ts` (new): every row class that is hidden with `hidden` in the vitals panel has a style rule that hides it. Fails today.
- `1280×800`, `/?diver=leatherback`, 2 s: no "Air coat" row, and no gap in its place.
- `1280×800`, `/?diver=penguin`, 2 s: the row is there. Then from the penguin to another dive without reloading: it is gone.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** Omitted optional flags (`null`/`undefined`) preserve existing user state (`localStorage`, active toggles) rather than resetting to `false`.
- [ ] **Idempotency & Re-Entry:** Firing a route, action, or `popstate` for the *already active* experience preserves in-flight state (chapter, elapsed progress).
- [ ] **History & Focus Hygiene:** Subsidiary/overlay transitions avoid flooding browser history and move focus out of newly hidden elements.
- [ ] **Panel-Swap Consistency:** When an action swaps one floating panel for another, align anchor offsets (`bottom`/`right`), surface tone, and width transitions.

### Track B — Visual, Simulation & Standards Retrofit
N/A — nothing drawn on the canvas changes

### Track C — Process / Tooling (replaces A and B)
N/A — app code

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-27 | 846/846 passing (`tests/vitals-air-coat.test.ts` added) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-27 | `shots.mjs` verified leatherback/penguin on desktop, phone, landscape |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(air-coat-on-other-divers): implemented`) | Complete | 2026-12-27 | `a85db54` |
| `/check-code <base-branch> plans/fixes/air-coat-on-other-divers` | PASS (2026-12-27, plans/code_reviews/20261227_fixes_check/report.md) | 2026-12-27 | Merged into `20261227-feature` via `20261227-bugs-2` |
| `/check-ui plans/fixes/air-coat-on-other-divers <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | PASS (2026-12-27, plans/code_reviews/20261227_fixes_check/report.md) | 2026-12-27 | Merged into `20261227-feature` via `20261227-bugs-2` |
