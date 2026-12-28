# Fix Spec: DVM Isolume label clamped to visible HUD (`dvm-isolume-label-clamped`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-27 | `--qualify S`: *"option 1"* (clamp it to the visible HUD area) |
| 2a — Build & Polish | Done | 2026-12-28 | Trigger: `bug-run --ready` |
| 2b — Checkpoint & Review | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Merged into `20261228-feature` via `20261228-bugs-1` (`e338b53`) |
| Archived | Archived | 2026-12-28 | `plans/fixes/shipped/dvm-isolume-label-clamped/` |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards (if Track B):** [`canvas-callouts-spec.md`](../../rules/standards/canvas-callouts-spec.md)
- **Source:** `20261225-bugs-1` F1
- **Player impact:** `blocked · on opening · stays · some players`
- **Size:** `S · clamp badgeY to hudLayout in dvm.ts`
- **Branch:** `daily_feature`
- **Prepared:** `437ecda`

![Isolume label clipped at bottom edge on landscape phone](shots/dvm-isolume-label-clamped-landscape.jpg)
*844×390 · `/?episode=dvm&test=true` · 30 s · `437ecda` · 2026-12-27*

## 1. Problem & Root Cause
`"Isolume • the light level they follow"` is off-screen at 5 s and clipped ~80% at 30 s on `844×390`, and can fall behind the open Story Panel on upright phone. In `ts/render/episodes/polarAbyssal/dvm.ts:550`, `badgeY` is drawn at raw `isolumeY + halfBandPx + 84` without clamping to `hudLayout`.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-27, --qualify): Clamp the `"Isolume • the light level they follow"` label inside the visible HUD area so it stays above the bottom edge and clear of the open panel (*"option 1"*). The approval covers only this.

- `ts/render/episodes/polarAbyssal/dvm.ts`: clamp `badgeY` inside the safe vertical bounds from `rctx.hudLayout` / viewport height so the pill stays fully visible and clear of open panels.

## What this change can break
- **Stories:** `dvm`
- **Elsewhere:** no
- **Sound and smoothness:** no — pure Y-coordinate clamp on an existing canvas label

## Must-run tests
- `tests/` (new or existing DVM test): verify the Isolume badge Y coordinate clamps within viewport/panel bounds on `844×390` when `isolumeY` is near the bottom.
- `844×390` · `/?episode=dvm&test=true` · 5 s & 30 s: full pill visible above bottom edge.
- `390×844` · `/?episode=dvm&xray=1` (Story Panel on) · 0 s: pill clear of open panel.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — canvas label vertical clamp only.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** respects `canvas-callouts-spec.md` live-HUD exclusion / safe bounds.
- [x] **Factual claims & telemetry:** no copy or numeric changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-28 | 856/856 tests pass (incl. `tests/dvm-isolume-badge.test.ts`) |
| Live browser check (`844×390` & `390×844`) | PASS | 2026-12-28 | Antigravity server `:38183`; desktop `1280×800`, phone `390×844` (Story Panel off & on), landscape `844×390` across 0–95 s |
| Local checkpoint commit (`fix(dvm-isolume-label-clamped): implemented`) | Complete | 2026-12-28 | `f0c166f` (merged `e338b53`) |
| `/check-code <base-branch> plans/fixes/dvm-isolume-label-clamped` | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Merged into `20261228-feature` via `20261228-bugs-1` |
| `/check-ui plans/fixes/dvm-isolume-label-clamped <base-branch> <url>` | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Merged into `20261228-feature` via `20261228-bugs-1` |
