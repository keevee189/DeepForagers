# Findings: small-process-fixes, 2026-12-28

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | Fixed bug marked Later counts in big-bug total | `tools/bug-list.mjs` | `(N big bugs)` counts a fixed bug marked Later as open | `bug-list.mjs` with a fixed bug marked Later | `openBugs` uses `counts.bugs - fixedBugs` without filtering Later |
| F2 | No CLI test for `Fixed · N` heading | `tools/bug-list.test.mjs` | No test runs the real command for the `"Fixed · N"` heading | Inspect `tools/bug-list.test.mjs` | Unit test only checks `renderStop` directly |

- **F1:** `small-process-fixes` /check-code N4, caused by this change (no picture: tool CLI output)
- **F2:** `small-process-fixes` /check-code N5, caused by this change (no picture: test coverage gap)
