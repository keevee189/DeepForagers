# Findings: check-features, 2026-12-25

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| C.261225221010 | A build is compared with the branch above it | `/check-features`, the list | Only if a lower code commit names both features and that branch has moved on since | Commit `fix(low, up): …` on `low`, build `up` on it, commit on `low` again, run `list` | `below` in `tools/check-features.mjs` counts commits that name both |

- **C.261225221010:** `check-features` trial S9, caused by this change; a tool, so no picture. Tried: commits that are only specs or documents no longer count
