# Fix Spec: Popover Stacking & `Esc` Dismissal Order (`popover-stacking-esc-order`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-21 | Carded from `/check-ui` T4 on `split-hotties-followup` (Vijay: *"Ok. lets raise them as 'fix' issues for investigation"*) |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(popover-stacking-esc-order): implemented`): |
| Archived | Implemented | 2026-12-24 | Built and reviewed in [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md) |

- **Track:** `Track A — UI / Routing / State`
- **Player impact:** looks wrong · using a feature · stays · everyone
- **Discovered during:** `/check-ui plans/fixes/split-hotties-followup 20261221 http://localhost:8129` (Test `T4`, pre-existing behavior untouched by `split-hotties-followup`)

## 1. Problem & Root Cause
During `/check-ui` on `1280×800` (`?diver=whale`), top-bar popovers stack incorrectly and `Esc` dismisses multiple popovers at once:

1. **Nested Popover API child leaves Settings open underneath Shortcuts:**
   - In `index.html:333`, `#btn-shortcuts` sits *inside* `<dialog id="settings-popover" popover="auto">` with `popovertarget="shortcuts-popover"`.
   - Under the HTML Popover API spec, invoking a `popover="auto"` target from inside another open `popover="auto"` treats `#shortcuts-popover` as a nested child of `#settings-popover` instead of a sibling. Both stay open simultaneously, and Settings text (`PLAYBACK SPEED`, `Gemini trademark`) bleeds through the translucent Expedition Shortcuts card.
2. **Single `Esc` dismisses both Settings and Shortcuts:**
   - In `ts/app/keyboard.ts:195-198`, `if (host.isSettingsOpen())` is checked *before* `else if (host.isShortcutsOpen())`. Pressing `Esc` calls `setSettingsOpen(false)`, which closes `#settings-popover` and cascades to close its nested child `#shortcuts-popover` in the same keypress.
3. **Opening Settings via `,` leaves Explorer Menu open:**
   - `setSettingsOpen(true)` in `ts/app/settings.ts:122-129` calls `setShortcutsOpen(host, false)` but does not close the Explorer Menu popover (`passportWiring.setExplorerMenuOpen(false)`).

4. **Focus is lost after closing Settings** (added from `parental-gate-popover-overlap /check-ui 2026-12-22 (Should-Fix S1)`, was there before that fix):
   - Opened from the Explorer Menu at `1280×800` and closed with `Esc` or its X, Settings leaves the focus on `<body>`; the next `Tab` lands on `#btn-shrink-depth`. `setSettingsOpen(false)` focuses `#btn-settings`, which sits inside the closed Explorer Menu, so it should focus `#btn-explorer-menu` instead.

### Repro Steps
1. Open `http://localhost:8129/?diver=whale` at `1280×800`.
2. Open **Settings & Controls**, then click **Keyboard Shortcuts `?`**.
   - **Expected:** Settings closes when Shortcuts opens (or Shortcuts stacks cleanly with opaque backing and `Esc` closes only the top popover).
   - **Actual:** Both remain open with text bleed-through; a single `Esc` closes both.
3. Open **Explorer Menu**, then press `,`.
   - **Expected:** Explorer Menu closes when Settings opens.
   - **Actual:** Explorer Menu remains open underneath Settings.

## 2. Proposed Fix & Files Touched
Investigate and confirm the simplest clean fix during ideation:
- Remove the nested native `popovertarget="shortcuts-popover"` attribute from `#btn-shortcuts` in `index.html` (or intercept the click in `ts/app/bindings.ts` with `e.preventDefault()`) so `setShortcutsOpen(true)` explicitly calls `setSettingsOpen(false)` before opening `#shortcuts-popover`.
- Ensure `setSettingsOpen(true)` in `ts/app/settings.ts` closes the Explorer Menu popover (`setExplorerMenuOpen(false)`).
- Reorder `Escape` handling in `ts/app/keyboard.ts` so `isShortcutsOpen()` is checked before `isSettingsOpen()` (defense in depth).
- Add a focused unit test covering mutual exclusion and `Esc` dismissal order across Settings, Shortcuts, and Explorer Menu.
- **Update UI tests (`tests/ui/smoke.ui.ts`):** Add a real-browser Popover API (`popover="auto"`) regression case for Settings → Shortcuts nesting, Explorer Menu → `,` swap, and single-`Esc` dismissal order. *(Note: `tests/ui/smoke.ui.ts` is currently at its `1,741`-line override cap in `tests/fixtures/file-size-budget.json`, so split or trim it before adding if needed.)*

**Candidate files:**
- `index.html`
- `ts/app/bindings.ts`
- `ts/app/settings.ts`
- `ts/app/keyboard.ts`
- `tests/` (new or existing HUD/settings topic test)
- `tests/ui/smoke.ui.ts`

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** N/A or verify during Phase 1c — popover open/close takes explicit `boolean`.
- [ ] **Idempotency & Re-Entry:** Pressing `,` or `?` twice cleanly toggles without leaving orphaned `aria-expanded` or `active-toggle` classes.
- [ ] **History & Focus Hygiene:** Closing a popover restores focus to its trigger (`#btn-settings` / `#btn-shortcuts` / `#btn-explorer-menu`) and never leaves focus on a hidden element.
- [ ] **Panel-Swap Consistency:** Swapping Explorer Menu ↔ Settings ↔ Shortcuts closes the previous popover cleanly with zero bleed-through.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no simulation, canvas, X-Ray, narration, or soundscape changes.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | |
| Local checkpoint commit (`fix(popover-stacking-esc-order): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/popover-stacking-esc-order` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/popover-stacking-esc-order <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
