# Findings: lighter-check-ui, 2026-12-26

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| C.261226203742 | An old build can stay behind | `tools/old-build.mjs` | If a worktree is deleted before `stop`, its old build goes on running, with its folder in `scratch/old-build/` | `start` in a worktree, remove that worktree, then look for the server | its notes are kept in the worktree's own git folder |

- **C.261226203742:** `lighter-check-ui` /check-code N1, caused by this change; no picture, nothing to see on a screen
