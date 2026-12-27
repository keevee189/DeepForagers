# Findings: 20261227-bugs-2, 2026-12-27

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | Spotlight pill briefly overlaps brine X-Ray card | Brine Pool, ch 2, small phones | Transient spotlight pill briefly covers short OCEAN/BRINE box | `375×667` · `/?episode=brine_pool&chapter=2` · 2 s; `568×320` · 12 s | Spotlight exclusions do not include brine pool X-Ray cards |

- **F1:** `brine-boxes-cut-off-phone` bug-fix look, was there before. No picture: transient 2 s pill overlap noted during `shots.mjs` sheet inspection
