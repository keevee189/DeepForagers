# Findings — `atlas-clear-initial-focus` (`/check-daily` 2026-12-29)

| ID | Severity | Area | Finding | Fix / Note |
| :--- | :--- | :--- | :--- | :--- |
| S1 | Should-Fix | `ts/atlasMap.ts:1323,1356-1357` | `ATLAS_FOCUS_RING_PAD_PX = 5` is added unscaled after multiplying by `s` (`1.22` pin / `1.14` orb), while `styles/07-atlas.css:546-551,678-683` applies `box-shadow: 0 0 0 5px` inside `transform: scale(...)` (`6.1 px` / `5.7 px` rendered). Minor outer-ring border graze (text 100% legible, zero disc/label overlap) on `americas_hawaii` phone `390×844` (`5.5 px`), `california_current` phone `390×844` (`3.0 px`), and `ross_sea` desktop `1280×800` (`1.1 px`). | Use `ATLAS_FOCUS_RING_PAD_PX * a.s` |

Source: `plans/code_reviews/20261230_atlas-clear-initial-focus_feature_check/report.md` (`987e792c`)
