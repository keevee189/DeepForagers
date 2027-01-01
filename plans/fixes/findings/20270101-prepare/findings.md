# Findings: prepare, 2027-01-01

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| C.270101153203 | `npm test` is red on the day branch | `plans/fixes/findings/20270101-resume-skill-runs-phase2/findings.md` | Its table has the columns ID, Tier, Where, Bug, Caused by, Source instead of the required six | `npm test` at `c6f5facc`: `tests/findings-format.test.ts` fails, 800 others pass | List written with its own column names |

- **C.270101153203:** `atlas-focus-ring-pad-scale` bug-run --prepare, was there before (no picture: a test result)
