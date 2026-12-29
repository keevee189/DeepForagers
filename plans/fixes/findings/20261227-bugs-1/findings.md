# Findings: 20261227-bugs-1, 2026-12-27

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| G.261227153714 | Sperm whale card button cut on mouse hover in phone-sized window | `Depth`, `412×915` / `390×844` with mouse | Hovering sperm whale leaves `Launch Dive →` cut off at viewport bottom (11.5 px at `412×915`, ~70 px at `390×844`) | `412×915` (mouse) · `/?test=true` → `Depth` → hover Sperm Whale | `pointermove` → `_select` (`ts/ui/depthColumn.ts:311`) places card inside tall wrap without viewport clamping; scrolling on hover would yank the icon away and close it |

- **G.261227153714:** `atlas-card-moves-into-view` fix F5, was there before; left out because hover is not a tap and viewport-clamped card placement is outside the approved tap-scroll fix (no picture: reproducible via mouse hover only, already reported in `20261224-map-card-button-cut-off-phone` F5) → later: "mouse in a phone sized window is not realistic"
