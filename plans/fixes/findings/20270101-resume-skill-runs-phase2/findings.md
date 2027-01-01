# Findings: `resume-skill-runs-phase2` (2027-01-01)

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| G.270101145937 | The daily bar names the next fix wrongly | `agents/tools/night.mjs:514` | `next` reads `fixone, fix fixone` instead of `fix fixone` or `fixone` | Read the `next` text of a `check-daily` bar with a waiting fix | `dailyBar` sets `` text: `fix ${f.id}` `` for fixes |

- **G.270101145937:** `resume-skill-runs-phase2` /check-code round 2 (Grok, 2027-01-01, N1 leftover), Nice-to-have, caused by this change
