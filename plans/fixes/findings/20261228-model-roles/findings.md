# Findings: `model-roles`, 2026-12-28

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| G.261230104632 | Model-name guard regex false-positives on prose and misses hyphenated IDs | `agents/tools/models.test.mjs:59` | Pattern `gemini\s+<word>` matches ordinary prose like `"in Gemini the sandbox"` and misses `"gemini-3-pro"` | Inspect `findHardcodedModelHits` in `agents/tools/models.test.mjs` | Space-only regex `\\bgemini\\s+...` in `sources` |

- **G.261230104632:** `model-roles` /check-code N3, was there before
