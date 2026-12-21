# Batch 20261219-micro-bench-2
- Base: 20261219-micro-bench-batch @ 51640d8 (card rewritten after Attempt 1)   Branch: 20261219-micro-bench-batch   Worktree: /data/agent-home/DeepForagers-local-micro-bench
- Model: ollama/qwen3.6:35b-coding (opencode v2.6.4, thinking default on)   Started: 2026-12-19 14:53   Baseline tests: 550 passing
- oc-card output: $AGENT_HOME/agents/tools/reports/20261219/oc-card-1453/ (copy in the scratch folder)

| Card | Attempt | Visible change | Local result | check-fixes | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| ask-out-loud-hint-tests | 2 | no | NEEDS REVIEW (fix-bug timed out, 2400 s, no commit) | PASS (check-fixes fixed: big-model build fd96018 after Attempt 2) | WIP patch kept in scratch |
- Finished: 2026-12-19 15:33 (oc-card), opencode v2.6.4 from PATH (old v1.19.6 removed by Vijay).

## Metrics
| Card | Step | Wall s | Turns | Generating s (tok) | Prefill s | Prompt reused | Biggest turn | Big-model lines | Lines (+/-) | Build tok | Tok/s |
| :--- | :--- | ---: | ---: | :--- | ---: | :--- | :--- | ---: | :--- | ---: | ---: |
| ask-out-loud-hint-tests | fix-bug | 2400 (timeout) | 40 | 1833 (37,742) to 15:28, then one more ~5.6k-char thinking turn cut off | 139 | 86 % | turn 36: 591 s, 11,108 tokens (one edit) | ~230 (tests) + 2 (prod) | n/a | 37742 | 20.6 |

Timeline: reading 0–2.4 min; first edit failed (not found) at 2.4; 4 failed edits by 7.7 min; first test run 8.7 min (constructor crash: `querySelectorAll` on a missing field); run 2 at 20 min (`classList.remove is not a function`); run 3 at 32 min (harness works, assertions fail as intended); timed out composing the next big edit. Never reached the production edit.

## Lessons
- Copying a ~40-field mock verbatim into three tests trades crashes for huge edits; at ~13 tok/s past 50k context each re-emit costs 5–10 min. README rule rewritten: big-mock cards are not `local-ok` until a shared harness factory exists.
- The 3-identical-failures stop never fired: each run failed differently (real progress), so the budget ran out anyway. A wall-clock rule ("no green after 25 min → Builder notes and stop") would have saved the WIP notes; draft for the fix-bug command, Vijay to decide.
- Big-model build: one shared fake-timer harness, 3 tests, ~10 minutes.

## Merge
`git checkout 20261219-micro-refresh-spec && git merge --ff-only 20261219-micro-bench-batch` (Vijay's call).
