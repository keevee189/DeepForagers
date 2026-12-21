# Batch 20261219-micro-bench
- Base: 20261219-micro-refresh-spec @ a2e52c0   Branch: 20261219-micro-bench-batch   Worktree: /data/agent-home/DeepForagers-local-micro-bench
- Model: ollama/qwen3.6:35b-coding (opencode v2.6.4, thinking default on)   Started: 2026-12-19 13:26   Baseline tests: 546 passing
- oc-card output: $AGENT_HOME/agents/tools/reports/20261219/oc-card-1326/ (copy in the scratch folder)
- Config freeze: /data/agent-home/scratch/claude/20261219-micro-bench/ (FREEZE.md, sha256.txt)

| Card | Attempt | Visible change | Local result | check-fixes | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| passport-live-resize-reflow | 1 | yes | CLEAN (74e3cf8) | PASS (check-fixes fixed: handler calls the tested helper, 38300d8); check-ui PASS | |
| story-title-gap | 1 | yes | CLEAN (eb35f62) | PASS; check-ui PASS | |
| ask-out-loud-hint-tests | 1 | no | NEEDS REVIEW (fix-bug timed out, 2400 s, no commit) | FAIL (Attempt 1): card rewritten, re-queued | WIP patch kept in scratch; tree restored |

- Finished: 2026-12-19 14:19 (batch wall 52m 43s). opencode v2.6.4 (`/usr/bin`), run with `PATH=/usr/bin:$PATH` because the v1.19.6 binary first on PATH cannot open the migrated DB.
- Batch tip after check-fixes: `npm run build && npm run typecheck && npm test` → 550 pass, 0 fail (baseline 546 + 2 passport + 2 story-title tests).

## Metrics
| Card | Step | Wall s | Turns | Waiting s | Generating s | Tools s | Denied | Prompt reused | Flags r1 | False flags | Big-model fix lines | Lines (+/-) | Build tok | Tok/s |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- | ---: | ---: | ---: | :--- | ---: | ---: |
| passport-live-resize-reflow | fix-bug | 296 | 29 | 65 | 230 | 51 | 2 (`npm run build`) | 0 % (cold) | | | | +39/-0 | 6054 | 33.4 |
| passport-live-resize-reflow | precheck | 158 | 8 | 34 | 123 | 82 | 0 | 0 % | 0 | 0 | 4 | – | – | – |
| story-title-gap | fix-bug | 195 | 24 | 23 | 172 | 59 | 3 (`npm run build`) | 86 % | | | | +35/-1 | 4726 | 34.6 |
| story-title-gap | precheck | 112 | 7 | 12 | 99 | 35 | 0 | 85 % | 0 | 0 | 0 | – | – | – |
| ask-out-loud-hint-tests | fix-bug | 2400 (timeout) | 58 | 160 | 2238 | 143 | 0 | 86 % | — | — | 0 | n/a | 32425 | 15.0 |

Card totals (oc-card): passport 454 s, 1 precheck round (Dec 14 comparable `replay-badge-below-pill` 553 s); story-title-gap 307 s, 1 round (comparable `canvas-type-scale-guard` 699 s, cold cache); ask-out-loud-hint-tests 2400 s timeout, 32,425 generated tokens, last prompt 72.5k tokens. Ollama per-session stats: `ollama-run-stats.txt` in the scratch folder.

## Lessons
- **Precheck missed (draft for `$AGENT_HOME/agents/opencode/commands/precheck.md`, Vijay installs + `opencode reload`):** new C13 "Helper wired" (FLAG an exported helper that only tests call: passport's `handleResize` inlined the comparison its helper covered); extend C9 NOTE to rows that claim `npm run build` (denied to the local agent, yet both CLEAN cards' rows listed it). Draft: `/data/agent-home/scratch/claude/20261219-micro-bench/precheck-edits-draft.md`.
- **No false flags** (0 flags on both prechecks). C3 test-first NOTE fired on both cards: neither builder recorded its failing run.
- **Card rules added to `plans/fixes/micro/README.md`:** no `npm run build` in local Acceptance; big mock harnesses are copied verbatim from a named line; a 3-identical-failures stop on multi-test cards; say that production must call a new helper.
- **Timeout cause (ask-out-loud-hint-tests):** the builder hand-built a reduced `dom` mock; the constructor's `bindEvents()` threw on missing fields every run, and long thinking turns (~39 s generating per turn) used the 40-minute budget.

## Merge
Vijay's call, after the spec branch is where you want it:
`git checkout 20261219-micro-refresh-spec && git merge --ff-only 20261219-micro-bench-batch`
(or merge `20261219-micro-bench-batch` into the day branch `20261219` with `/ship-build`).
