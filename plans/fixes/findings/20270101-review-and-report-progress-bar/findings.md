# Findings: review-and-report-progress-bar, 2027-01-01

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| K.270101142031 | §3 lacks progress.mjs failure carve-out | `skills/review-and-report/SKILL.md` §3 step 1 | A `PASS` without the Closed block never counts, even if `progress.mjs` itself failed | Read §2:30 fallback, then §3:35 | §2 got the carve-out; §3 did not |

- **K.270101142031:** `review-and-report-progress-bar` /check-code N1, caused by this change (no picture: skill wording)
