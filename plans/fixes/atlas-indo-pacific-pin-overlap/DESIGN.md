# Fix Spec: Indo-Pacific map pin overlap between Bluefin Tuna and Thresher (`atlas-indo-pacific-pin-overlap`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-27 | `--qualify S`: *"option 1"* (fix properly: nudge pin/label placement) |
| 2a — Build & Polish | Pending | | Trigger: `bug-run --prepare` then `bug-run --ready` |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(atlas-indo-pacific-pin-overlap): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `20261227-bugs-1-check` F2
- **Bug ID:** G.261227203209
- **Player impact:** `blocked · on opening · stays · some players`
- **Size:** `S · adjust Indo-Pacific pin offset in atlas map`
- **Branch:** `daily_feature`

![Thresher pin covers part of Bluefin Tuna pin and name](shots/atlas-indo-pacific-pin-overlap-landscape.webp)
*861×384 · `/?atlas=indo_pacific`, scrolled 130 px · `437ecda` · 2026-12-27*

## 1. Problem & Root Cause
On the Indo-Pacific atlas map on sideways phone (`861×384`, scrolled 130 px), the Thresher Shark's pin covers part of the Bluefin Tuna's pin and name; tapping the overlap opens the Thresher.

Cause: not looked into. Find it first.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-27, --qualify): Fix properly — nudge the Indo-Pacific pin/label placement so both pins are visible and cleanly tappable (*"option 1"*). The approval covers only this.

- Files to confirm in `bug-run --prepare`: `ts/atlasMap.ts` (and/or atlas marker layout data).

## What this change can break
- **Stories:** none
- **Elsewhere:** Indo-Pacific atlas map pin positions and labels
- **Sound and smoothness:** no

## Must-run tests
- `861×384` · `/?atlas=indo_pacific&test=true`, scrolled 130 px: Bluefin Tuna and Thresher Shark pins and labels do not overlap and each opens its own card.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** N/A.
- [ ] **Idempotency & Re-Entry:** N/A.
- [ ] **History & Focus Hygiene:** verify both pins remain keyboard/tap reachable.
- [ ] **Panel-Swap Consistency:** N/A.

### Track B — Visual, Simulation & Standards Retrofit
N/A — atlas map pin layout only.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`861×384`) | | | |
| Local checkpoint commit (`fix(atlas-indo-pacific-pin-overlap): implemented`) | | | |
| `/check-code <base-branch> plans/fixes/atlas-indo-pacific-pin-overlap` | | | |
| `/check-ui plans/fixes/atlas-indo-pacific-pin-overlap <base-branch> <url>` | | | |
