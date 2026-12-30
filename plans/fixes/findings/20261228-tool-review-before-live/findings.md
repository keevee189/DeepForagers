# Findings: `tool-review-before-live`, 2026-12-28

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| G.261230104633 | Urgent ship-without-review skips `skipped` row for single-repo tools | `agents/skills/ship-build/SKILL.md:36` | A tool with no code in another repo never gets the agents repo question (**Tool Repos**, step 2–3), so the `skipped` row and *review still to do* row are never written | Read **Urgent** exception in `agents/skills/ship-build/SKILL.md` | Exception gates writing the rows on the **Tool Repos** step 3 answer |

- **G.261230104633:** `tool-review-before-live` /check-code N5, was there before
