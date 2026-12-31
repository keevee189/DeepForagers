# Findings: shots-overview-wraps, 2026-12-30

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| X.261230201848 | Limit the model-name audit to files tracked by Git | `agents/tools/models.test.mjs:50` | The audit fails on ignored files under `skills/.system/` and `tools/reports/`. | Run `node --test tools/models.test.mjs` from the live agents checkout. | The audit walks both directories without checking which files Git tracks. |

- **X.261230201848:** `shots-overview-wraps` /ship-build N1, was there before; no picture for this CLI test failure → codex-setup
