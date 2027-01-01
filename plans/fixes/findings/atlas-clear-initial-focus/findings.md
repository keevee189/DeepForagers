# Findings: `atlas-clear-initial-focus`, 2026-12-29

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| G.261230104630 | Atlas focus ring grazes border on phones | Atlas (`ts/atlasMap.ts:1323,1356-1357`) | Outer focus ring grazes border on `americas_hawaii` (`5.5 px`), `california_current` (`3.0 px`) phone and `ross_sea` (`1.1 px`) desktop | `390×844` · Atlas `americas_hawaii` / `california_current`; `1280×800` `ross_sea` | `ATLAS_FOCUS_RING_PAD_PX = 5` added unscaled instead of `ATLAS_FOCUS_RING_PAD_PX * a.s` (`styles/07-atlas.css:546-551,678-683`) |

- **G.261230104630:** `atlas-clear-initial-focus` /check-feature S1 (`plans/code_reviews/20261230_atlas-clear-initial-focus_feature_check/report.md`, `987e792c`), was there before → atlas-focus-ring-pad-scale
