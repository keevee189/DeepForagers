# Findings — `20261225-bugs-1`

Pre-existing findings recorded during bug run `20261225-bugs-1` (2026-12-25).

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | Isolume label clipped at bottom / not clamped to live HUD | Vertical Migration, ch 1–2, landscape phone & upright phone (panel on) | `"Isolume • the light level they follow"` is off-screen at 5 s and clipped ~80% at 30 s on `844×390`, and can fall behind the open Story Panel on upright phone | `844×390` · `/?episode=dvm&test=true` · 5 s & 30 s (or `390×844` with Story Panel on, `/?episode=dvm&xray=1`, 0 s) | `ts/render/episodes/polarAbyssal/dvm.ts:540` draws `badgeY` at raw `isolumeY + halfBandPx + 84` without clamping to `hudLayout` |
| F2 | Water surface is drawn over the fixed card, so its text looks crossed out | Vertical Migration, upright phone, from about 65 s | The water line runs through the `Time` / `Belly glow` card at the top right in every picture from 65 s to 105 s. Sideways phones are fine | `390×844` or `412×915` · `/?episode=dvm&test=true&xray=1` · 65 s, 90 s | `ts/renderer.ts` step 10 (`_drawSurfaceWaves`) runs after the episode has drawn its card (`ts/render/episodes/polarAbyssal/dvm.ts`, part 8). Draw the card after the water |

- **F1:** `phone-fixes` /check-code (spotted in diff) & /check-ui S1, was there before

![F1: Isolume label clipped at bottom edge on landscape phone](S1-landscape.jpg) *844×390 · 30 s into Vertical Migration*

- **F2:** caused by `phone-fixes` §7; found by Claude after the run, missed by its reviews

![F2: The water line crosses the card](F2-phone.jpg) *390×844 · 65 s into Vertical Migration*
