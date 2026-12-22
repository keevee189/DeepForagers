# Fix Spec: Atlas Marker & Badge Minor Overlap (`atlas-marker-badge-overlap`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-21 | Carded from `split-hotties-followup` `/check-ui` Should-Fix (`T2`, `T8`) during `/ship-build` archival |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(atlas-marker-badge-overlap): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `split-hotties-followup /check-ui 2026-12-21` (`T2`, `T8`)
- **Player impact:** blocked · on opening · stays · some players

![Gulf & Florida count badge covers the start of the Leatherback label](shots/atlas-marker-badge-overlap-desktop.webp)
*`1280×800` · `/`, close the Quick Tour, no scrolling · all the time · `cf87242` · 2026-12-22*

![Electric Ray circle covers the middle of the Leatherback label](shots/atlas-marker-badge-overlap-landscape.webp)
*`844×390` · `/`, close the Quick Tour, scroll to the map · all the time · `cf87242` · 2026-12-22*

## 1. Problem & Root Cause
Minor marker/badge overlap observed on the Expedition Atlas across two viewports:
1. **`1280×800` (`T2`):** The green `4` cluster badge on `Gulf & Florida` slightly touches the left edge of the `Leatherback` marker circle (`Spotlight Expeditions` sits below the `800px` fold).
2. **`844×390` landscape phone (`T8`):** Desktop pin layout puts the `Electric Ray` circle partially overlapping the `Leatherback` label.

### Repro Steps
1. Open `http://localhost:8129/` at `1280×800` and inspect `Gulf & Florida` cluster badge vs. `Leatherback` pin.
2. Resize to `844×390` and inspect `Electric Ray` circle vs. `Leatherback` label.
   - **Expected:** Clean separation between cluster count badges, marker discs, and name tags at both desktop and landscape-phone widths.
   - **Actual:** Badge/circle slightly touches at `1280×800` and overlaps label at `844×390`.

## 2. Proposed Fix & Files Touched
- Tune pin/badge offset or narrow-view threshold / collision nudge for the `Gulf & Florida`, `Leatherback`, and `Electric Ray` markers in `ts/atlasMap.ts` and/or `styles/07-atlas.css`.
- Add/update footprint separation assertions in `tests/atlasMap.test.ts` (or `tests/sim-atlas-navigation.test.ts`).

**Candidate files:**
- `ts/atlasMap.ts`
- `styles/07-atlas.css`
- `tests/atlasMap.test.ts`

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** N/A — layout geometry only.
- [ ] **Idempotency & Re-Entry:** Zooming in/out of clusters restores clean spacing.
- [ ] **History & Focus Hygiene:** Keyboard/pointer focus rings stay aligned with repositioned markers.
- [ ] **Panel-Swap Consistency:** N/A.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no simulation, canvas, X-Ray, narration, or soundscape changes.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | |
| Local checkpoint commit (`fix(atlas-marker-badge-overlap): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/atlas-marker-badge-overlap` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/atlas-marker-badge-overlap <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
