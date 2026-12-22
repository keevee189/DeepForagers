# Fix Spec: Parental Gate Popover Overlap (`parental-gate-popover-overlap`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-21 | Carded from `split-hotties-followup` `/check-ui` Should-Fix (`T6`) during `/ship-build` archival |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(parental-gate-popover-overlap): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `split-hotties-followup /check-ui 2026-12-21` (`T6`)
- **Player impact:** blocked · unusual steps · stays · everyone

![Settings popover runs down over the Story Dock and the Kame button](shots/parental-gate-popover-overlap-desktop.webp)
*`1280×800` · `/?diver=whale&test=true`, Settings, expand **Voice Questions (Adult Setup)** · while the section is open · `cf87242` · 2026-12-22*

## 1. Problem & Root Cause
At `1280×800`, expanding **Voice Questions (Adult Setup)** / **Parental Gate** inside **Settings & Controls** causes the popover to overflow/scroll downward and overlap the bottom Story Dock, Kame button, and voice tooltip pill.

### Repro Steps
1. Open `http://localhost:8129/?diver=whale&test=true` at `1280×800`.
2. Open **Settings & Controls** and expand **Voice Questions (Adult Setup)** (unlocking Parental Gate with `7 × 8 = 56` + consent).
   - **Expected:** Settings popover stays bounded above the Story Dock with clean internal scrolling (or compact layout) and never covers the Kame button or voice tooltip.
   - **Actual:** Popover overflows downward and overlaps the bottom Story Dock, Kame button, and voice tooltip pill.

## 2. Proposed Fix & Files Touched
- Constrain `#settings-popover` `max-height` relative to viewport height minus top bar and bottom Story Dock height (with `overflow-y: auto`), and/or tighten vertical spacing inside the Parental Gate / Voice Questions section.
- Verify `1280×800`, `390×844`, and `844×390` landscape phone.

**Candidate files:**
- `styles/02-top-bar-popovers.css`
- `styles/08-voice-landscape.css`

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** N/A — pure CSS/layout sizing.
- [ ] **Idempotency & Re-Entry:** Expanding/collapsing Parental Gate repeatedly keeps popover bounded cleanly.
- [ ] **History & Focus Hygiene:** Internal scrolling keeps focused controls reachable inside `#settings-popover`.
- [ ] **Panel-Swap Consistency:** Matches Settings & Controls anchor offsets across viewports.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no simulation, canvas, X-Ray, narration, or soundscape changes.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | |
| Local checkpoint commit (`fix(parental-gate-popover-overlap): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/parental-gate-popover-overlap` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/parental-gate-popover-overlap <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
