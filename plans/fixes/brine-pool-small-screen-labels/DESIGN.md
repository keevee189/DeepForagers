# Fix Spec: Brine Pool small-screen X-Ray cards & spotlight pill (`brine-pool-small-screen-labels`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-27 | `--qualify S`: *"ok. my understanding was to drop it for iphone se(small screens) , adjust it to be a bit more left aligned for medium size (iphone 16) and leave it as is for big screens(iphone 16 pro)"* |
| 2a — Build & Polish | Pending | | Trigger: `bug-run --ready` |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(brine-pool-small-screen-labels): implemented`): |
| Archived | Pending | | |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards (if Track B):** [`canvas-callouts-spec.md`](../../rules/standards/canvas-callouts-spec.md)
- **Source:** `20261227-bugs-2` F1
- **Bug ID:** G.261227203156
- **Player impact:** `blocked · on opening · clears itself · some players`
- **Stuck:** 2026-12-27, 20261228-bugs-1: 852×393 and 874×402 already render unclipped compact OCEAN/BRINE cards (only small-screen spotlight overlap remains); see report for the one question before changing card layout. (.reports/bug-run/20261228-bugs-1/brine-pool-small-screen-labels-fix.md)
- **Size:** `S · brinePool.ts card left-shift clamp + small-screen spotlight exclusion`
- **Branch:** `daily_feature`

## 1. Problem & Root Cause
On small landscape phones (`568×320`), the spotlight pill `"165 PSU Density Wall"` touches the right-hand brine X-Ray card (`OCEAN SEAWATER` / `ANOXIC BRINE LAKE`). In addition, on medium landscape phones like iPhone 16 (~`852×393`), `ts/render/episodes/polarAbyssal/brinePool.ts:58` computes:
```ts
const longRightPanelX = Math.max(centerX + 132, Math.min(viewportWidth - longCardW - 24, rightShoreX + 52));
```
where `Math.max(centerX + 132, ...)` overrides the right-edge clamp and pushes both long cards past the right edge even though there is open space to their left. On iPhone 16 Pro (~`874×402`) and larger screens, both cards already fit cleanly.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-27, --qualify): *"drop it for iphone se(small screens) , adjust it to be a bit more left aligned for medium size (iphone 16) and leave it as is for big screens(iphone 16 pro)"*. The approval covers only this.

- **iPhone SE / small screens (`568×320` landscape, `375×667` upright):** hide/drop the overlapping spotlight pill.
- **iPhone 16 / medium screens (~`852×393`):** shift both brine X-Ray cards further left into the free space so they fit cleanly inside the right edge without clipping.
- **iPhone 16 Pro (~`874×402`) and larger:** leave completely unchanged.
- File: `ts/render/episodes/polarAbyssal/brinePool.ts` (and spotlight exclusion/gate if needed).

## What this change can break
- **Stories:** `brine_pool`
- **Elsewhere:** no
- **Sound and smoothness:** no — layout clamp and small-screen pill suppression

## Must-run tests
- `tests/` (unit test): verify brine X-Ray card rects fit inside `viewportWidth` on `852×393` and remain unchanged on `874×402+`.
- `568×320` · `/?episode=brine_pool&chapter=2` · 11–12 s: overlapping spotlight pill is hidden/dropped.
- `852×393` (iPhone 16 landscape) · `/?episode=brine_pool&chapter=4`: both long X-Ray cards fully visible inside the right edge.
- `874×402` (iPhone 16 Pro landscape) · `/?episode=brine_pool&chapter=4`: layout unchanged.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — canvas card placement and pill visibility only.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** respects `canvas-callouts-spec.md` viewport bounds.
- [x] **Factual claims & telemetry:** no copy or numeric changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`568×320`, `852×393`, `874×402`) | | | |
| Local checkpoint commit (`fix(brine-pool-small-screen-labels): implemented`) | | | |
| `/check-code <base-branch> plans/fixes/brine-pool-small-screen-labels` | | | |
| `/check-ui plans/fixes/brine-pool-small-screen-labels <base-branch> <url>` | | | |
