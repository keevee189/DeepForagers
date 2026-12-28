# Findings — `tool-review-before-live` (2026-12-28)

| ID | File / Area | Tier | Status | Description |
| :--- | :--- | :--- | :--- | :--- |
| `F1` (`N5`) | `agents/skills/ship-build/SKILL.md:36` | Nice-to-have | open | A tool with no code in another repo never gets the agents repo question (**Tool Repos**, step 2–3), so the `skipped` row and *review still to do* findings row would never be written under the Urgent (*"ship without review"*) exception. For such a tool, *"ship without review"* should count as the yes. |
