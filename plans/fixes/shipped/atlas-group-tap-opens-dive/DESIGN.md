# Micro-Spec: Tapping an Atlas group on a phone can open a dive (`atlas-group-tap-opens-dive`)
- **Status:** Implemented
- **Suitability:** needs bigger model — depends on the order of touch and mouse events in a real browser
- **Track:** A (UI / Routing / State)
- **Source:** `/check-ui --merge main` on `20261222`, 2026-12-22 (Must-Fix M1; accepted by Vijay: "Accept and card"); was there before, `main` (`9891ccb`) does the same
- **Player impact:** blocked · using a feature · stays · some players
- **Prepared:** 2026-12-23, antigravity, at 40b9f72
- **Suggestion:** approve (option 1), prevents accidental dive launches on upright phones and matches both the Atlas hint and landscape phone behavior
- **Approved:** 2026-12-23 — Vijay: *"yes"* (Option 1: zoom in at once)
- **Archived:** 2026-12-23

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

## Decision
- **2026-12-23:** Option 1 chosen — **Zoom in at once** on a touch tap (matches the map hint and landscape phone behavior).

## Fix
Track `lastPointerType` on `ExpeditionAtlasController` (set on `atlasMapWrap` `pointerdown`, updated on non-touch `pointermove` and `pointerover`, cleared on `keydown` so keyboard Tab/Arrow focus keeps showing previews). In `.atlas-cluster`'s `mouseenter` and `focus` listeners (`ts/ui/controllers/expeditionAtlas.ts:1010-1023`), skip opening `#atlas-preview-card` when `this.lastPointerType === 'touch'` (keeping `:focus-visible` keyboard focus previews intact) so the subsequent `click` calls `this.zoomToCluster(cluster.id)`.

## Allowed files
`ts/ui/controllers/expeditionAtlas.ts`, `tests/ui/atlasClusterTapContract.ts`, `tests/ui/smoke.ui.ts` (at its 1,743-line cap in `tests/fixtures/file-size-budget.json`: keep within 1,743 lines by combining import/call lines or trimming blank lines)

## Failing test first
In `tests/ui/atlasClusterTapContract.ts` wired into `tests/ui/smoke.ui.ts`: in a touch-enabled Playwright context (`hasTouch: true`) at `390×844` on `/?test=true`, tap `"Americas & HI"` at its center, 12 px above center, and 12 px below center. Assert that the URL never gets `diver=` or `episode=`, `#welcome-overlay` stays visible, and `#btn-atlas-back` becomes visible (zoomed into the cluster). Fails today for the two outer taps.

## Could go wrong
- On hybrid touch+mouse or touch+keyboard devices, failing to reset `lastPointerType` on non-touch `pointermove`/`pointerdown` or `keydown` would suppress mouse hover or keyboard focus previews on clusters after a touch tap.
- Handling zoom on `pointerdown` instead of `click` would trigger zoom during a scroll drag; letting `click` handle Option 1 preserves scroll-cancel.

## Out of scope
- Changing single-pin touch behavior (`.atlas-pin`), desktop mouse hover previews, or keyboard arrow/Enter navigation on the Atlas.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-23 | `d15ec4f` (typecheck, build, 649/649 unit tests; `npm run test:ui` 60/61 + `atlas-cluster-tap` 1/1 PASS after desktop selector fix) |
| `/check-code 20261223 plans/fixes/micro/atlas-group-tap-opens-dive` | PASS | 2026-12-23 | Reviewed d15ec4f; Must-Fix: 0; deferred: N1 (attach console/pageerror listeners to phone/hybrid contexts in atlasClusterTapContract.ts) |
| `/check-ui plans/fixes/micro/atlas-group-tap-opens-dive 20261223 http://localhost:8129` | PASS | 2026-12-23 | Reviewed d15ec4f (built from d15ec4f) on Antigravity `:8129`; simulated input; Must-Fix: 0; deferred: none; blocked: T5 (rig-throttled rAF: Atlas 43.4% / max 50.0 ms vs whale 100.0% / max 16.8 ms), T7 (real-phone physical touch manual check) |
