# Micro-Spec: Tapping an Atlas group on a phone can open a dive (`atlas-group-tap-opens-dive`)
- **Status:** Exploring
- **Suitability:** needs bigger model — depends on the order of touch and mouse events in a real browser
- **Track:** A (UI / Routing / State)
- **Source:** `/check-ui --merge main` on `20261222`, 2026-12-22 (Must-Fix M1; accepted by Vijay: "Accept and card"); was there before, `main` (`9891ccb`) does the same
- **Player impact:** blocked · using a feature · stays · some players

![The group's card lies over the group; the red ring shows the tap, on the Narwhal button](shots/atlas-group-tap-opens-dive-phone.webp)
*`390×844` · `/?test=true`, tap "Americas & HI" 12 px above its middle · the card shown here appears under the finger, and the same tap presses the button in the ring · `947b6b4` · 2026-12-22*

## Goal
Tapping a group on the Atlas never opens a dive.

## Background & evidence
- **Seen (simulated touch, `390×844`):** a tap 12 px above the middle opens `?diver=narwhal`, 14 px below opens `?diver=beaked_whale`. In the exact middle it hits a gap between the buttons, and only the card opens. Not tried on a real phone.
- **Order of events, logged:** `touchend` → `mouseover` on the group → its `mouseenter` handler opens the card → `mousedown` and `click` land on `.atlas-member-chip` in the card.
- **Cause:** in `ts/ui/controllers/expeditionAtlas.ts`, the group button (`btn.className = 'atlas-cluster'`) opens its card on `mouseenter` without checking for touch. Single markers have a touch `pointerdown` handler (`previewPinnedByTap`); groups have none.
- **On landscape phones** (`844×390`) the one group tried zoomed in at once: its card did not open under the finger.

## Your choice
What should a tap on a group do?
1. **Zoom in at once** (recommended): the hint under the map says "select a region cluster to zoom in", and the landscape phone already does it. The card with its list is then not shown for a tap.
2. **Open the card**, and zoom with its *Zoom In* button or a second tap, as single markers do.

## Likely fix
Remember that the last pointer was touch, and skip the group's `mouseenter` card for it. The `click` then reaches the group and zooms in. For option 2, copy the markers' touch `pointerdown` handler. Mouse hover and keyboard focus stay as they are.

## Allowed files
`ts/ui/controllers/expeditionAtlas.ts`, `tests/ui/smoke.ui.ts` (at its line cap in `tests/fixtures/file-size-budget.json`: trim or split first)

## Failing test first
In a touch browser at `390×844`, tap "Americas & HI" at its middle and 12 px above and below. Assert that the URL never gets `diver=` or `episode=`. Fails today for the two outer taps.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-code <base-branch> plans/fixes/micro/atlas-group-tap-opens-dive` | | | |
| `/check-ui` | | | |
