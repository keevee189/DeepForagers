# Findings — `20261225-bugs-1`

Pre-existing findings recorded during bug run `20261225-bugs-1` (2026-12-25).

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | Isolume label clipped at bottom / not clamped to live HUD | Vertical Migration, ch 1–2, landscape phone & upright phone (panel on) | `"Isolume • the light level they follow"` is off-screen at 5 s and clipped ~80% at 30 s on `844×390`, and can fall behind the open Story Panel on upright phone | `844×390` · `/?episode=dvm&test=true` · 5 s & 30 s (or `390×844` with Story Panel on, `/?episode=dvm&xray=1`, 0 s) | `ts/render/episodes/polarAbyssal/dvm.ts:540` draws `badgeY` at raw `isolumeY + halfBandPx + 84` without clamping to `hudLayout` |
| F2 | Water surface is drawn over the fixed card, so its text looks crossed out | Vertical Migration, upright phone, from about 65 s | The water line runs through the `Time` / `Belly glow` card at the top right in every picture from 65 s to 105 s. Sideways phones are fine | `390×844` or `412×915` · `/?episode=dvm&test=true&xray=1` · 65 s, 90 s | `ts/renderer.ts` step 10 (`_drawSurfaceWaves`) runs after the episode has drawn its card (`ts/render/episodes/polarAbyssal/dvm.ts`, part 8). Draw the card after the water |
| G.261225125158 | Card stays open when you tap the text under the map | Atlas, Depth view, phone | Tapping open water closes the animal's card; tapping the text below the map does not | `390×844` · `/?test=true` · Depth, scroll down, tap the sperm whale, then the text under the map | The text (`#atlas-map-footer`) is outside `#atlas-depth-wrap`. The browser test "Depth view" taps there by mistake (`tests/ui/depthColumnContract.ts:448`) and fails |

- **F1:** `phone-fixes` /check-code (spotted in diff) & /check-ui S1, was there before → dvm-isolume-label-clamped

![F1: Isolume label clipped at bottom edge on landscape phone](S1-landscape.jpg) *844×390 · 30 s into Vertical Migration*

- **F2:** caused by `phone-fixes` §7; found by Claude after the run, missed by its reviews → migration-water-over-card

![F2: The water line crosses the card](F2-phone.jpg) *390×844 · 65 s into Vertical Migration*

- **G.261225125158:** found by Claude in the browser tests after the `mobile-panels` merge, reproduced by Vijay, was there before. No picture: the card just stays → later: "Low priority bug. we can just record it as such"
