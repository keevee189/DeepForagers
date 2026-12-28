# Fix Spec: Vertical Migration: the water line runs through the small card on phones (`migration-water-over-card`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-27 | *"Yes, both"*, *"Yes, write them"* (`bug-run --qualify`) |
| 2a — Build & Polish | Complete | 2026-12-27 | Implemented in `bug-run` (`20261227-bugs-2`) |
| 2b — Checkpoint & Review | PASS (2026-12-27, plans/code_reviews/20261227_fixes_check/report.md) | 2026-12-27 | Commit `4d4587e` |
| Archived | Archived | 2026-12-27 | `plans/fixes/shipped/migration-water-over-card/` (`20261227-bugs-2`) |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
- **Source:** `20261225-bugs-1` F2
- **Player impact:** blocked · on opening · stays · some players
- **Size:** M · drawing order in the shared renderer
- **Prepared:** 2026-12-27, claude, at fa9759e
- **Found:** "Phantom Seafloor Echo" scene label overlaps the Time / Belly glow card on upright phones (`390×844` and `412×915`, 90 s); was there before

![The water line crosses out the text of the card](shots/migration-water-over-card-phone.jpg)
*`390×844` · `/?episode=dvm&xray=1` · from 65 s · picture from the finding, seen again at `fa9759e`, 2026-12-27*

## 1. Problem & Root Cause
In the Great Vertical Migration on upright phones, the water line is drawn over the `Time` / `Belly glow` card at the top right, so its text looks crossed out (65 to 105 s). Seen again on 2026-12-27 at `390×844` and `412×915`, at 65 and 90 s. Sideways phones are fine.
- Cause: `ts/renderer.ts` step 10 (`_drawSurfaceWaves`) runs after the story has drawn its card (`ts/render/episodes/polarAbyssal/dvm.ts`, part 8).

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-27, --qualify): the card is drawn on top of the water. Vijay: *"Yes, both"*, *"Yes, write them"*. The approval covers only this.

- Part 8 of the story (the card, nothing else) is drawn after step 10 of the renderer. Its place, look and fading stay the same.
- Only this story: the order for every other story and dive stays as it is.
- Files: `ts/render/episodes/polarAbyssal/dvm.ts`, `ts/renderer.ts`.

## What this change can break
- **Stories:** `dvm`
- **Elsewhere:** `ts/renderer.ts` is shared: the order of drawing in the other stories must not change
- **Sound and smoothness:** no, only place, order or visibility of something already drawn

## Must-run tests
- A unit test that records the drawing order: in `dvm`, the card comes after the water line. Fails today.
- `390×844` and `412×915`, `/?episode=dvm&xray=1`, 65 and 90 s: no line runs through the card, and its text can be read.
- `844×390` and `1280×800`, the same moments: as before. Another story with water in view (`brinicle`), `390×844`: as before.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — no routing or state change

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** Drawing order only; card position, look, fading, and `dvmCardRect` exclusions are unchanged (`canvas-callouts-spec.md`).
- [x] **Factual claims & telemetry:** Unchanged — same `Time` / `Belly glow` / phase copy and values.

### Track C — Process / Tooling (replaces A and B)
N/A — app code

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-27 | 849/849 passing (new drawing-order test in `tests/sim-hud-xray.test.ts` failed before fix, passes after) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-27 | Worktree server `:44725` (`shots.mjs`): DVM at `390×844`, `412×915`, `844×390`, `1280×800` (65, 90, 115 s) and Brinicle at `390×844` (10, 30 s); 0 app errors |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(migration-water-over-card): implemented`) | Complete | 2026-12-27 | `4d4587e` |
| `/check-code <base-branch> plans/fixes/migration-water-over-card` | PASS (2026-12-27, plans/code_reviews/20261227_fixes_check/report.md) | 2026-12-27 | Merged into `20261227-feature` via `20261227-bugs-2` |
| `/check-ui plans/fixes/migration-water-over-card <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | PASS (2026-12-27, plans/code_reviews/20261227_fixes_check/report.md) | 2026-12-27 | Merged into `20261227-feature` via `20261227-bugs-2` |
