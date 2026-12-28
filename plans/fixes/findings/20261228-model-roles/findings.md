# Findings — `model-roles` (2026-12-28)

| ID | File / Area | Tier | Status | Description |
| :--- | :--- | :--- | :--- | :--- |
| `F1` (`N3`) | `agents/tools/models.test.mjs:59` | Nice-to-have | open | The guard pattern `gemini\s+<word>` also matches ordinary prose such as `"in Gemini the sandbox"`, and misses hyphenated model ids such as `"gemini-3-pro"`. |
