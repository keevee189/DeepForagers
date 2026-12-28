# Fix Spec: DVM "Phantom Seafloor Echo" overlaps status card (`dvm-echo-over-status-card`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-27 | `--qualify S`: *"It briefly happned over the panel. not under"* / *"Yes. you should add it as a bug. it should be under"* |
| 2a — Build & Polish | Done | 2026-12-28 | Trigger: `bug-run --ready` |
| 2b — Checkpoint & Review | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Merged into `20261228-feature` via `20261228-bugs-1` (`1ec67b3`) |
| Archived | Archived | 2026-12-28 | `plans/fixes/shipped/dvm-echo-over-status-card/` |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards (if Track B):** [`canvas-callouts-spec.md`](../../rules/standards/canvas-callouts-spec.md)
- **Source:** `20261227-bugs-2` F2
- **Player impact:** `blocked · on opening · clears itself · some players`
- **Size:** `S · exclude status card rect for echo label in dvm.ts`
- **Branch:** `daily_feature`
- **Prepared:** `437ecda`

![Phantom Seafloor Echo overlaps the status card](shots/dvm-echo-over-status-card-phone.jpg)
*390×844 · `/?episode=dvm&xray=1` · chapter 3 (confirmed repeatedly at 11 s, 17 s, and 29 s in Vijay's recording) · `437ecda` · 2026-12-27*

## 1. Problem & Root Cause
On upright phones (`390×844` / `412×915`) during Vertical Migration chapter 3, the `"Phantom Seafloor Echo"` scene pill briefly renders **over** the top-right `Time / Belly glow / Starlight Midnight / Phantom Seafloor` status card (observed three times across Vijay's 30 s recording). In `ts/render/episodes/polarAbyssal/dvm.ts:488`, the callout is routed through `rctx.enqueueSceneLabel` (or fallback `dvmEchoCalloutPos`) without keeping clear underneath the status card rect.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-27, --qualify): Exclude the status card rect so `"Phantom Seafloor Echo"` always stays clear underneath the status card (*"Yes. you should add it as a bug. it should be under"*). The approval covers only this.

- `ts/render/episodes/polarAbyssal/dvm.ts` (and/or `ts/episodes/dvm.ts` `dvmEchoCalloutPos`): ensure the `"Phantom Seafloor Echo"` scene label keeps clear below the status card rect on upright phones (both via `enqueueSceneLabel` exclusions and the fallback helper).

## What this change can break
- **Stories:** `dvm`
- **Elsewhere:** no (if kept local to `dvm.ts`)
- **Sound and smoothness:** no — pure label exclusion / vertical bound

## Must-run tests
- `tests/` (DVM echo callout test): verify `"Phantom Seafloor Echo"` stays below the status card rect on `390×844` and `412×915`.
- `390×844` · `/?episode=dvm&xray=1` · chapter 3 (step through 30 s): label never overlaps the `Time / Belly glow` status card.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — canvas label exclusion only.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** respects `canvas-callouts-spec.md` live-HUD exclusion.
- [x] **Factual claims & telemetry:** no copy or numeric changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-28 | 860/860 tests pass (incl. `tests/dvm-echo-callout.test.ts`) |
| Live browser check (`390×844`) | PASS | 2026-12-28 | Antigravity server `:42185`; phone `390×844`, landscape `844×390`, desktop `1280×800` across Ch 3–4 (5–52 s) |
| Local checkpoint commit (`fix(dvm-echo-over-status-card): implemented`) | Complete | 2026-12-28 | `605c92c` (merged `1ec67b3`) |
| `/check-code <base-branch> plans/fixes/dvm-echo-over-status-card` | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Merged into `20261228-feature` via `20261228-bugs-1` |
| `/check-ui plans/fixes/dvm-echo-over-status-card <base-branch> <url>` | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Merged into `20261228-feature` via `20261228-bugs-1` |
