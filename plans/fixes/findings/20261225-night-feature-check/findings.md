# Findings: night-feature-check, 2026-12-25

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| C.261225174133 | Later code still counts as checked | `tools/night.mjs`, `clear` | Code that reaches the collecting branch after "all good" goes in without a check; only the tests see it | Check a feature, change its code on the collecting branch, `night clear` | The report's commit is not compared with the branch |
| C.261225174134 | Extending a shipped feature is not noticed | `tools/project-summary.mjs`, `waitingFeatures` | A feature that is already shipped and is extended on the collecting branch goes in unchecked | Change a shipped feature's code and spec there, then `night status` | Only newly archived specs count as finished |
| C.261225174135 | Repair after a red test gets no review | `skills/check-night/SKILL.md`, *In the morning* | The text goes from the repair straight to `/check-night`, and does not say to merge the `-fixes` branch back | Read the last section | Follows from F1 |
| C.261225174136 | Old report clears a reopened feature | `tools/project-summary.mjs`, `waitingFeatures` | If a shipped spec is moved back and built again, its earlier signed-off report still counts | `git mv` a shipped spec back, build, archive, `night clear` | Reports that the daily branch already has are not left out |
| C.261225174137 | Last line in backticks is misread | `tools/project-summary.mjs`, `waitingFeatures` | `Night: all good` in backticks counts as wrong and holds up the night | End a report with that line in backticks, `night status` | Only asterisks are allowed before the line; the skill shows it in backticks |

- **C.261225174133:** `night-feature-check` trial N3, caused by this change. No picture: a script or its text
- **C.261225174134:** `night-feature-check` trial N7, second half, caused by this change. No picture: a script or its text
- **C.261225174135:** `night-feature-check` trial N9, caused by this change. No picture: a script or its text
- **C.261225174136:** `night-feature-check` trial N10, caused by this change. No picture: a script or its text
- **C.261225174137:** `night-feature-check` trial N11, caused by this change. No picture: a script or its text
