# Findings: `faster-check-daily`, 2026-12-28

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| G.261230104631 | Morning summary still names `/check-daily` after sign-off | `agents/tools/project-summary.mjs:852` | Waiting-features line still mentions `/check-daily` after sign-off instead of the 2.6b finish flow | Run `project-summary` with a signed-off feature waiting on `<day>-feature` | `decisions()` hardcodes `checked, waits for the merge: /check-daily` |

- **G.261230104631:** `faster-check-daily` /check-code N7, was there before
