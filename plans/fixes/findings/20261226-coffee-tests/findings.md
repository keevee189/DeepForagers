# Findings: coffee-tests, 2026-12-26

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| C.261226233554 | An import without names is not seen | `tools/local-tests.mjs` | A new `import './setup.js'` in a browser test file counts as no change, if `setup.js` was there already | add such a line, run the script with `--list`: *none* | only imports with names are compared |

- **C.261226233554:** `coffee-tests` /check-code N5, caused by this change; no picture, nothing to see on a screen
