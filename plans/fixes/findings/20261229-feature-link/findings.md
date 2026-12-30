# Findings: `feature-link`, 2026-12-29

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| G.261230104634 | `LIVE_LOCKED` test never asserts env var is unset in spawned server | `agents/tools/live.test.mjs:314-331` | Test title claims `without leaking LIVE_LOCKED` but never asserts `process.env.LIVE_LOCKED` is absent in the server response | Inspect CLI test in `agents/tools/live.test.mjs` | Test checks only `cli-ok` response (`tools/live.mjs:290` does delete it) |
| G.261230104635 | No unit test for `live show` when server crashes on startup | `agents/tools/live.test.mjs:238-332` | Startup-crash cleanup and log-tail error path (`tools/live.mjs:249-253`) has no failing-server unit test | Inspect `live show / hide` suite in `agents/tools/live.test.mjs` | Missing test case |

- **G.261230104634:** `feature-link` /check-code N1, was there before
- **G.261230104635:** `feature-link` /check-code N2, was there before
