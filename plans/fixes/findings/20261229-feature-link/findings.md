# Findings — `feature-link` (2026-12-29)

| ID | File / Area | Tier | Status | Description |
| :--- | :--- | :--- | :--- | :--- |
| `F1` (`N1`) | `agents/tools/live.test.mjs:314-331` | Nice-to-have | open | Test title claims `without leaking LIVE_LOCKED` but never asserts `process.env.LIVE_LOCKED` is unset in the spawned server (`tools/live.mjs:290` does delete it). Assert `LIVE_LOCKED` is absent in the server response. |
| `F2` (`N2`) | `agents/tools/live.test.mjs:238-332` | Nice-to-have | open | No unit test for `show` when the server crashes on startup (`tools/live.mjs:249-253` cleanup & log-tail error). Add a failing-server test case. |
