# Findings: bug-consultation, 2026-12-24

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | Overview picture gets very wide | Picture tool, `shots.mjs` | 60 moments give one row 29,896 px wide, too wide to read | `--at` with 60 moments | each size is one row |

- **F1:** `bug-consultation` /check-code N1, caused by this change; no picture, a tool → shots-overview-wraps
