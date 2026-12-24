# Micro-Spec: The hammerhead's "Gills Sealed" tag touches the readout bar on upright phones (`hammerhead-tag-touches-readouts-phone`)
- **Status:** Implemented (2026-12-24), built and reviewed in [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md)
- **Suitability:** needs bigger model — the result needs a look on screen
- **Track:** B (Visual) — `canvas-callouts-spec.md` (live HUD exclusion)
- **Source:** `barreleye-dome-label-clearance /check-ui 2026-12-23` (seen, not counted), in the bug run `20261223-bugs-2`; was there before: the base build looks the same
- **Player impact:** looks wrong · on opening · clears itself · some players
- **Attached to:** `quick-fixes-20261224`

![The tag "GILLS SEALED • THERMOS LOCKED" sticks to the bottom edge of the readout bar](shots/hammerhead-tag-touches-readouts-phone-phone.webp)
*`390×844` · `/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true` · about 6 s after loading, part of the screen · `9289592` · 2026-12-23*

## Goal
On upright phones, the tag "GILLS SEALED • THERMOS LOCKED" keeps a gap to the dive readouts.

## Background & evidence
- In chapter 2 the tag's top edge lies under the bottom edge of the readout bar. Its text can be read whole.
- **Likely cause, not confirmed:** `drawCuttlefishKineticBadge` is called with a fixed height of 112 (`ts/render/episodes/pelagicHunters/hammerheadBreathHold.ts:967`), whatever the bottom of the readout bar is.
- **To check first:** other phone sizes, and the other episodes that draw this kind of tag at a fixed height.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 680 of 680, as part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md) |
| `/check-code 20261223` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 54fe401 |
| `/check-ui plans/fixes/quick-fixes-20261224 20261223 http://localhost:8124` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 0cd5a8c |
