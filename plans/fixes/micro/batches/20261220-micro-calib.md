# Batch 20261220-micro-calib
- Base: 20261219-micro-refresh-spec @ dfd16b4   Branch: 20261220-micro-calib-batch   Worktree: /data/agent-home/DeepForagers-local-micro-calib
- Model: ollama/qwen3.6:35b-coding (opencode v2.6.4, thinking default on; config sha256 = 12-19 freeze)   Started: 2026-12-19 20:07   Baseline tests: 553 passing
- Purpose: context-threshold calibration (observe-only: no kill; minute-by-minute context from the Ollama log)
- oc-card output: $AGENT_HOME/agents/tools/reports/20261219/oc-card-2007/, oc-card-2035/, oc-card-2113/ (copies in /data/agent-home/scratch/claude/20261220-micro-calib/)

| Card | Attempt | Visible change | Local result | check-fixes | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| real-speed-badge-clear-telemetry | 1 | yes | CLEAN (db3e7db), 1 round, 961 s | PASS (check-fixes fixed: scan non-vacuous, b4197de); check-ui PASS | |
| cuttlefish-pill-vs-tier4-card | 1 | yes | NEEDS REVIEW: stopped uncommitted, 601 s (existing guard test failed) | PASS (check-fixes fixed: committed 885fd27 + guard accepts label helper 1dee6ab); check-ui PASS | option 1 |
| narwhal-tusk-tap-prey | 1 | yes | CLEAN (c3213c9, 2dbe3ae), 2 rounds, 2207 s | PASS (check-fixes fixed: committed forgotten catalog 653629d); check-ui PASS | run 2 |
| voice-mock-budget-unit-test | 1 | no | CLEAN (5d9a4ac), 1 round, 1449 s | FAIL (Attempt 1): vacuous test, reverted 8abb326; card rewritten, re-queued | hard case, run 3 |
- Runs: 1 = 20:07–20:34 (real-speed, cuttlefish; stopped on dirty tree), 2 = 20:35–21:12 (narwhal; stopped on dirty tree), 3 = 21:13–21:37 (voice-mock). Batch tip after check-fixes: build OK, 566 pass, 0 fail.

## Metrics (observe-only calibration)
| Card | Step | Wall s | Turns | Gen s | Out tok | Peak ctx | Ctx at 2 / 8 min | Result | Lines (+/-) | Build tok | Tok/s |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | :--- | :--- | :--- | ---: | ---: |
| real-speed-badge | fix-bug | 548 | 31 | 393 | 9,701 | 60k | 46k / 57k | CLEAN (4 edit errors) | +72/-4 | 9701 | 27.1 |
| real-speed-badge | precheck | 412 | 7 | 346 | 6,749 | 25k | | 0 flags | – | – | – |
| cuttlefish-pill | fix-bug | 601 | 19 | 499 | 3,704 | 27k | 19k / 27k | correct, stopped on guard test | +39/-2 | 3704 | 13.6 |
| narwhal-tusk-tap | fix-bug | 1034 | 76 | 907 | 19,318 | 55k | 24k / 36k | built | +94/-24 | 19318 | 23.0 |
| narwhal-tusk-tap | precheck r1 | 612 | 11 | 580 | 10,505 | 29k | | 1 flag (false) | – | – | – |
| narwhal-tusk-tap | fix-flags + precheck r2 | 559 | 20 | 501 | 7,764 | 23k | | CLEAN | – | – | – |
| voice-mock | fix-bug | 1339 | 34 | 1186 | 18,389 | 67k | 44k / 51k | vacuous test | +33/-0 | 18389 | 16.2 |
| voice-mock | precheck | 110 | 4 | 97 | 2,302 | 18k | | 0 flags (missed vacuity) | – | – | – |

Cache reuse: 0 % in run 1 (prompt cache cold after a 5 h idle), 85–100 % in runs 2–3.

**Context calibration (with 12-19 data):** successful fix-bug steps peaked at 22k, 27k, 31k, 55k and 60k; failures at 67k (vacuous), 72k and 77k (timeouts). Peak context is driven as much by the files read up front (real-speed hit 46k in 2 min reading 5 render files) as by card size, so a 50k kill would have stopped 2 of 5 good cards. Time separates better so far: every good fix-bug finished within 17 min; every failure ran past 22 min. Not a rule yet: 9 data points.

## Lessons
- **Dirty tree stops the whole batch (twice tonight):** cuttlefish (stopped by design) and narwhal (forgot to `git add` an Allowed file) each blocked every card after it. Overnight mode needs: save the diff as a patch, reset, mark, continue (oc-card change, Vijay's agents folder).
- **Precheck false flag (draft):** C5 counted literals in re-indented lines as new; compare `git diff -w` (ignore whitespace) so moved code is not re-flagged. Cost ~13 min (precheck r1 + fix-flags + precheck r2).
- **Precheck misses (draft):** C1 should FAIL on a dirty tree (`git status --porcelain` not empty) so a forgotten Allowed file is caught before commit; for test-only cards C2 should ask for a recorded mutation check.
- **Card rules (README):** before handing a card over, grep `tests/` for any literal the card moves or rewrites (guard tests); test-only cards must include a mutation check and must say "do not change expected values to match".
- **Big-model fix lines:** real-speed 4, cuttlefish 3, narwhal 0 (commit only), voice-mock 0 (reverted).

## Merge
`git checkout 20261219-micro-refresh-spec && git merge --ff-only 20261220-micro-calib-batch` (Vijay's call).
