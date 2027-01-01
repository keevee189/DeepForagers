# Findings: `resume-skill-runs-phase2` (2027-01-01)

| ID | Tier | Where | Bug | Caused by | Source |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `G.270101145937` | Nice-to-have | `agents/tools/night.mjs:514` | `dailyBar` sets `text: \`fix ${f.id}\`` for fixes, so `next` reads `fixone, fix fixone` instead of `fix fixone` or `fixone`. | caused by this change | `resume-skill-runs-phase2` `/check-code` round 2 (Grok, 2027-01-01, N1 leftover) |
