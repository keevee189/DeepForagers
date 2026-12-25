# Findings — `20261225-bugs-1`

Pre-existing findings recorded during bug run `20261225-bugs-1` (2026-12-25).

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | Isolume label clipped at bottom / not clamped to live HUD | Vertical Migration, ch 1–2, landscape phone & upright phone (panel on) | `"Isolume • the light level they follow"` is off-screen at 5 s and clipped ~80% at 30 s on `844×390`, and can fall behind the open Story Panel on upright phone | `844×390` · `/?episode=dvm&test=true` · 5 s & 30 s (or `390×844` with Story Panel on, `/?episode=dvm&xray=1`, 0 s) | `ts/render/episodes/polarAbyssal/dvm.ts:540` draws `badgeY` at raw `isolumeY + halfBandPx + 84` without clamping to `hudLayout` |

- **F1:** `phone-fixes` /check-code (spotted in diff) & /check-ui S1, was there before

![F1: Isolume label clipped at bottom edge on landscape phone](S1-landscape.jpg) *844×390 · 30 s into Vertical Migration*
