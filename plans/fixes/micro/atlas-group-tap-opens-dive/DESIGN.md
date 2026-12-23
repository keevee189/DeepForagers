# Micro-Spec: Tapping an Atlas group on a phone can open a dive (`atlas-group-tap-opens-dive`)
- **Status:** Exploring
- **Suitability:** needs bigger model — depends on the order of touch and mouse events in a real browser
- **Track:** A (UI / Routing / State)
- **Source:** `/check-ui --merge main` on `20261222`, 2026-12-22 (Must-Fix M1; accepted by Vijay: "Accept and card"); was there before, `main` (`9891ccb`) does the same
- **Player impact:** blocked · using a feature · stays · some players
- **Prepared:** 2026-12-23, antigravity, at 40b9f72
- **Suggestion:** approve (option 1), prevents accidental dive launches on upright phones and matches both the Atlas hint and landscape phone behavior

![The group's card lies over the group; the red ring shows the tap, on the Narwhal button](shots/atlas-group-tap-opens-dive-phone.webp)
*`390×844` · `/?test=true`, tap "Americas & HI" 12 px above its middle · the card shown here appears under the finger, and the same tap presses the button in the ring · `947b6b4` · 2026-12-22*

## Goal
Tapping a group on the Atlas never opens a dive.

## Background & evidence
- **Confirmed still present at `40b9f72`** (code untouched since `947b6b4`).
- **Seen (simulated touch, `390×844`):** a tap 12 px above the middle opens `?diver=narwhal`, 14 px below opens `?diver=beaked_whale`. In the exact middle it hits a gap between the buttons, and only the card opens. Not tried on a real phone.
- **Order of events, logged:** `touchend` → `mouseover` on the group → its `mouseenter` handler opens the card → `mousedown` and `click` land on `.atlas-member-chip` in the card.
- **Cause:** in `ExpeditionAtlasController._renderMarkers` (`ts/ui/controllers/expeditionAtlas.ts:1010-1033`), the group button (`btn.className = 'atlas-cluster'`) opens `#atlas-preview-card` on `mouseenter` and `focus` without checking for touch, and has no touch `pointerdown` handling (unlike `.atlas-pin` at `:949-961`). The `atlasMapWrap` `pointerdown` / `pointermove` listeners (`ts/ui/controllers/expeditionAtlas.ts:269-281`) see `ev.pointerType`, but do not record whether the last pointer was touch.
- **On landscape phones** (`844×390`) the one group tried zoomed in at once: its card did not open under the finger.

## Your choice
What should a tap on a group do?
1. **Zoom in at once** (recommended): the hint under the map says "select a region cluster to zoom in", and the landscape phone already does it. The card with its list is then not shown for a tap.
2. **Open the card**, and zoom with its *Zoom In* button or a second tap, as single markers do.

## Fix
- **Option 1 (recommended — zoom in at once):** Track `lastPointerType` on `ExpeditionAtlasController` (set on `atlasMapWrap` `pointerdown`, updated on non-touch `pointermove`, cleared on `keydown` so keyboard Tab/Arrow focus keeps showing previews). In `.atlas-cluster`'s `mouseenter` and `focus` listeners (`ts/ui/controllers/expeditionAtlas.ts:1010-1023`), return early when `this.lastPointerType === 'touch'` so `#atlas-preview-card` does not open under the finger and the subsequent `click` calls `this.zoomToCluster(cluster.id)`.
- **Option 2 (open card first):** Add a touch `pointerdown` listener on `.atlas-cluster` matching `.atlas-pin` (`ts/ui/controllers/expeditionAtlas.ts:949-961`): on first touch tap, call `ev.preventDefault()`, set `this.previewPinnedByTap = true`, and call `this._showClusterPreview(cluster.id)`; on second touch tap while pinned, call `this.zoomToCluster(cluster.id)`. Guard `.atlas-cluster`'s `click` listener with `if (ev.detail === 0 || !this.previewPinnedByTap)`.

## Allowed files
`ts/ui/controllers/expeditionAtlas.ts`, `tests/ui/atlasClusterTapContract.ts`, `tests/ui/smoke.ui.ts` (at its 1,743-line cap in `tests/fixtures/file-size-budget.json`: keep within 1,743 lines by combining import/call lines or trimming blank lines)

## Failing test first
In `tests/ui/atlasClusterTapContract.ts` wired into `tests/ui/smoke.ui.ts`: in a touch-enabled Playwright context (`hasTouch: true`) at `390×844` on `/?test=true`, tap `"Americas & HI"` at its center, 12 px above center, and 12 px below center. Assert that the URL never gets `diver=` or `episode=`, and assert the chosen behavior (Option 1: zooms into the cluster with `#btn-atlas-back` visible; Option 2: opens `#atlas-preview-card` without launching). Fails today for the two outer taps.

## Could go wrong
- On hybrid touch+mouse or touch+keyboard devices, failing to reset `lastPointerType` on non-touch `pointermove`/`pointerdown` or `keydown` would suppress mouse hover or keyboard focus previews on clusters after a touch tap.
- Handling zoom on `pointerdown` instead of `click` would trigger zoom during a scroll drag; letting `click` handle Option 1 preserves scroll-cancel.

## Out of scope
- Changing single-pin touch behavior (`.atlas-pin`), desktop mouse hover previews, or keyboard arrow/Enter navigation on the Atlas.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-code <base-branch> plans/fixes/micro/atlas-group-tap-opens-dive` | | | |
| `/check-ui` | | | |
