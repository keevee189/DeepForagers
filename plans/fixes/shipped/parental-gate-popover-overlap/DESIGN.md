# Fix Spec: Parental Gate Popover Overlap (`parental-gate-popover-overlap`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-22 | "Approve all" (Vijay, in `fix-bugs`). Carded from `split-hotties-followup` `/check-ui` Should-Fix (`T6`) during `/ship-build` archival |
| 2a — Build & Polish | Done | 2026-12-22 | Started by "Approve all" in `fix-bugs`; "Ready for review" |
| 2b — Checkpoint & Review | PASS | 2026-12-22 | Commit (`fix(parental-gate-popover-overlap): implemented`): `485b141` |
| Archived | Done | 2026-12-22 | "Archive and merge" (Vijay) |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `split-hotties-followup /check-ui 2026-12-21` (`T6`)
- **Player impact:** blocked · unusual steps · stays · everyone
- **Prepared:** 2026-12-22, claude, at 1e84513
- **Suggestion:** approve, a small style change with nothing hidden at `1280×800`

![Settings popover runs down over the Story Dock and the Kame button](shots/parental-gate-popover-overlap-desktop.webp)
*`1280×800` · `/?diver=whale&test=true`, Settings, expand **Voice Questions (Adult Setup)** · while the section is open · `cf87242` · 2026-12-22*

## 1. Problem & Root Cause
**Still happens.** Measured in the browser at `1e84513`, with Settings open on a dive or a story:

| Screen | Story panel starts at | Settings ends at, setup closed | Settings ends at, setup open |
| :--- | ---: | ---: | ---: |
| `1280×800` | 661 | 681 | 784 |
| `1024×768` | 629 | 681 | 752 |
| `1440×900` | 761 | 681 | 852 |
| `390×844` | 738 | 681 | 828 |
| `768×1024` | 918 | 681 | 852 |

So at `1280×800` it already covers 20 px of the story panel before the setup is opened. With the setup open it also covers Kame (698–750). At `1920×1080` it opens beside the story panel and covers nothing.

- **Cause:** `.settings-popover` (`styles/02-top-bar-popovers.css:670`) has `max-height: calc(100vh - 80px)`. That leaves room for the top bar but none for the story panel: 139 px at the bottom on desktop, 106 px at 768 px wide or less.
- When it scrolls, it also shows the browser's wide white scroll bar. That takes 15 px, wraps two setting names onto a second line and makes the panel taller still.

## 2. Proposed Fix & Files Touched
All in `styles/02-top-bar-popovers.css`:
1. Keep `max-height: calc(100vh - 80px)` as the base. Landscape phones and windows up to 600 px tall stay as they are.
2. `@media (min-height: 601px)`: `.settings-popover { max-height: calc(100vh - 207px); }`, which ends it 4 px above the desktop story panel.
3. `@media (min-height: 601px) and (max-width: 768px)`: `calc(100vh - 174px)`, 4 px above the phone story panel.
4. On `.settings-popover`: `scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, 0.36) rgba(6, 17, 36, 0.2);`, the same as the chat list.
5. `.settings-section + .settings-section`: `margin-top: 7px; padding-top: 6px` (now 11 and 10). The closed menu then fits at `1280×800` without scrolling.

**Tried in scratch** at `1280×800`: closed, all 591 px of the menu fit. With the setup open, Settings ends at 657, the story panel starts at 661, and *Unlock Voice Mic* is visible without scrolling.

**Files:** `styles/02-top-bar-popovers.css`, `tests/quick-tour.test.ts` (it already reads the Settings markup). `index.html` and `ts/pwa.ts` only to raise the `?v=` number and `SHELL_CACHE`, and only if `v=65` has already reached `main`.

**Failing test first** (`tests/quick-tour.test.ts`): *"Settings ends above the story panel"*. Read `top` and the three `max-height` values from the stylesheet. Assert `top + max-height ≤ 100vh − 139 px` for the desktop rule and `≤ 100vh − 106 px` for the phone rule. It fails today because only the 80 px rule exists.

**What could go wrong**
- With the setup open, *Chat History* and *View & Utilities* need scrolling at `1280×800`. On windows shorter than about 800 px the closed menu needs a little scrolling too.
- On the Atlas or with the Story Panel off, Settings also stops early, although no story panel is there. Accepted: one size everywhere, and Kame stays clear.
- Arrow keys move between rows that may be scrolled out of view: check that the focused row scrolls into view.

**Checked while building (2026-12-22):** the story panel is the same height in all 128 chapters (32 dives and stories): 139 px from the bottom at `1280×800` and `1024×768`, 106 px at `768×1024`, `390×844` and `360×640`. `Tab` scrolls every control into view at ten sizes. No version number was raised: `main` still has `v=63`.

- **Found** (added to `popover-stacking-esc-order`): after closing Settings with `Esc` or its X (opened from the Explorer Menu, `1280×800`), the keyboard focus goes to the page itself, not the menu button, and the next `Tab` starts at the depth panel; was there before

**Out of scope:** landscape phones, where Settings has always opened over Kame; the Shortcuts panel; the wording of the setup.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** N/A — pure CSS/layout sizing.
- [x] **Idempotency & Re-Entry:** Expanding/collapsing Parental Gate repeatedly keeps popover bounded cleanly.
- [x] **History & Focus Hygiene:** Internal scrolling keeps focused controls reachable inside `#settings-popover`.
- [x] **Panel-Swap Consistency:** Matches Settings & Controls anchor offsets across viewports.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no simulation, canvas, X-Ray, narration, or soundscape changes.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-22 | 649/649; `npm run test:ui` smoke 50 passed, 0 failed |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-22 | Done in `/check-ui` below, at eight sizes |
| Local checkpoint commit (`fix(parental-gate-popover-overlap): implemented`) | Done | 2026-12-22 | `485b141`, clean tree |
| `/check-code 20261222 plans/fixes/parental-gate-popover-overlap` | PASS | 2026-12-22 | Reviewed 485b141; Must-Fix: 0; deferred: none |
| `/check-ui plans/fixes/parental-gate-popover-overlap 20261222 http://localhost:8124` | PASS | 2026-12-22 | Reviewed a5322b9 (built from a5322b9), Claude's server `:8124`; Must-Fix: 0; deferred: S1 (focus lost after closing Settings, was there before); Should-Fix → `popover-stacking-esc-order`; blocked: T9 (rig-throttled rAF) |
