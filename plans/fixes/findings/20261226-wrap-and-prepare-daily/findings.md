# Findings: wrap-and-prepare-daily, 2026-12-26

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| C.261226131852 | Weekly check misses left-out tests without a scene | `/check-weekly`, its picks | A test left out by a wrap counts there only if it names a scene; bug fix tests often name none | A wrap with more than 30 tests, then `picks.mjs` | The list names scenes only for global features and the bag |

- **C.261226131852:** `wrap-and-prepare-daily` /check-code N1, caused by this change. No picture: a script, nothing to see
