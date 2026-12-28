# Fix Spec: Mantis Shrimp rewind pill text overflows box (`mantis-rewind-pill-fit`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-27 | `--qualify S`: *"0k 14,23,24"* (clear-cut fix) |
| 2a — Build & Polish | Pending | | Trigger: `bug-run --ready` |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(mantis-rewind-pill-fit): implemented`): |
| Archived | Pending | | |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards (if Track B):** [`canvas-callouts-spec.md`](../../rules/standards/canvas-callouts-spec.md)
- **Source:** `20261226-low-seabeds` F4
- **Player impact:** `looks wrong · on opening · clears itself · everyone`
- **Size:** `S · widen rewind pill box in mantisShrimpStrike.ts`
- **Branch:** `daily_feature`
- **Prepared:** `437ecda`

![REWINDING 2.7 MS STRIKE touches box edges in STRIKE & STRAIN card](shots/mantis-rewind-pill-fit-landscape.jpg)
*844×390 · `/?episode=mantis_shrimp_strike&chapter=3` · 7 s · `437ecda` · 2026-12-27*

## 1. Problem & Root Cause
`"REWINDING 2.7 MS STRIKE…"` touches/runs over the edges of the small status box inside the Mantis Shrimp `"STRIKE & STRAIN"` side card on both `844×390` and `1280×800` at 6–7 s into chapter 3.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-27, --qualify): Size/fit the `"REWINDING 2.7 MS STRIKE…"` text or box inside the Mantis Shrimp `"STRIKE & STRAIN"` side card so it stays cleanly padded inside (*"0k 14,23,24"*). The approval covers only this.

- `ts/render/episodes/sensoryReef/mantisShrimpStrike.ts`: ensure the rewind status line inside the `"STRIKE & STRAIN"` side card fits with clean horizontal padding (shorten or adjust font/box width, matching the slow-mo status line).

## What this change can break
- **Stories:** `mantis_shrimp_strike`
- **Elsewhere:** no
- **Sound and smoothness:** no — text fit inside existing side card

## Must-run tests
- `tests/` (unit test if helper-based): verify the rewind line fits inside the card inner width with padding.
- `844×390` & `1280×800` · `/?episode=mantis_shrimp_strike&chapter=3` · 6–7 s (rewind) & 8 s (slow-mo): text cleanly padded inside box.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — side card text fit only.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** keeps side-card typography legible under `canvas-callouts-spec.md`.
- [x] **Factual claims & telemetry:** no numeric or factual changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`844×390` & `1280×800`) | | | |
| Local checkpoint commit (`fix(mantis-rewind-pill-fit): implemented`) | | | |
| `/check-code <base-branch> plans/fixes/mantis-rewind-pill-fit` | | | |
| `/check-ui plans/fixes/mantis-rewind-pill-fit <base-branch> <url>` | | | |
