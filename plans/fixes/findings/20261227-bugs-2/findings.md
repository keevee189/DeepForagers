# Findings: 20261227-bugs-2, 2026-12-27

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | Spotlight pill briefly overlaps brine X-Ray card | Brine Pool, ch 2, small phones | Transient spotlight pill briefly covers short OCEAN/BRINE box | `375×667` · `/?episode=brine_pool&chapter=2` · 2 s; `568×320` · 12 s | Spotlight exclusions do not include brine pool X-Ray cards |
| F2 | "Phantom Seafloor Echo" label overlaps the status card | Vertical Migration, ch 3, upright phone | The `"Phantom Seafloor Echo"` scene pill overlaps the `Time` / `Belly glow` card at top right | `390×844` or `412×915` · `/?episode=dvm&xray=1` · 90 s | not looked into |

- **F1:** `brine-boxes-cut-off-phone` bug-fix look, was there before. No picture: transient 2 s pill overlap noted during `shots.mjs` sheet inspection → brine-pool-small-screen-labels
- **F2:** `migration-water-over-card` bug-fix look, was there before → dvm-echo-over-status-card

![F2: Phantom Seafloor Echo overlaps the status card](F2-phone.jpg) *390×844 · 90 s into Vertical Migration*
