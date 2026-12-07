# Weekly Check Ledger — DeepForagers

> **Rules:**
> - Status values in `Smoke (score / status)`: `Open`, `Short-circuited` (Phase 1 skipped by circuit breaker), or `Override` (circuit breaker tripped, user chose to walk anyway).
> - `Picks (score)` records **canonical IDs only** (e.g., `beaked_whale (13)`), never display names.
> - Skipped/cut picks are marked `id (deferred)` and excluded from staleness and total check counts on future runs.
> - Dirty-tree overrides record `Commit` as `<short-sha>-dirty`.
> - `<last-run-commit>` for `git diff` anchors to the most recent `Open` or `Override` row (skipping `Short-circuited` rows).
> - **Usefulness review:** After 4 completed walks, review `Escaped` and `npm run test:ui` catch rates to decide whether to keep, shrink, or retire the manual weekly walk.

| Date | Commit | Smoke (score / status) | Picks (score) | Must / Should / Pre-existing | Escaped | Minutes |
| :--- | :--- | :--- | :--- | :---: | :--- | :-: |
| 2026-12-07 | `0625fd3-dirty` | `0 / Open` | `beaked_whale (13), cuttlefish_hypnosis (14), dolphin_mud_ring (14), electric_ray_battery (14), barreleye_thief (12)` | `4 / 1 / 1` | `test:ui, check-ui, check-code` | 9 |
