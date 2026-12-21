# Batch 20261221-micro-night-1
- **Status:** Run finished, needs `/check-fixes`. Cards: Vijay, 2026-12-21: "Spec approved". Batch file: Vijay, 2026-12-21: "sounds good. put it on the daily branch."
- **Roles:** Antigravity dispatches (`/dispatch-fixes`). Claude reviews (`/check-fixes`) in a separate session, so the agent that ran the batch does not judge it.
- **Purpose:** first real night-mode run with Qwen, compared with the 2026-12-19 batches ([micro-bench](./20261219-micro-bench.md), [micro-bench-2](./20261219-micro-bench-2.md), [micro-calib](./20261220-micro-calib.md)).

## Plan
- Base: `20261221` @ `987fc31`   Branch: `20261221-micro-night-1-batch`   Worktree: `/data/agent-home/DeepForagers-local-20261221-micro-night-1`
- Model: `ollama/qwen3.6:35b-coding`   Night run: yes (batch size 5), also when started in the daytime
- Expected baseline: 577 tests passing, typecheck clean
- Time: at most 30 min per card (20 build + 10 precheck), about 2.5 h for the batch

Launch from the worktree, with the cards in this order:

```bash
node $AGENT_HOME/agents/tools/oc-card.mjs --night expressive-routes-6flag-comments real-speed-badge-test-scan-helper quick-tour-q-over-passport quick-tour-stage-keyboard voice-mock-budget-unit-test-2
```

**Before launch:** run every gate in `/dispatch-fixes` sections 1 and 2, fill in "Run" below, and commit this file on the batch branch. If a card fails a gate or the baseline is not green, stop and tell Vijay.

**While it runs:** do not edit or commit anything in the worktree, this file included. The runner resets the tree after a failed card, so edits would be lost, and a commit made mid-build can make a card look built. Follow progress in `night-summary.md` in the oc-card folder (updated after each card). To stop after the current card: `touch $AGENT_HOME/agents/tools/reports/STOP`.

**After it ends:** copy the results from `night-summary.md` into the card table, set the Status line to "Run finished, needs `/check-fixes`", commit as `docs(micro): batch micro-night-1 results`, and tell Vijay. Do not push, merge or fix cards.

## Run (dispatch fills in)
- Started: 2026-12-21 10:20:04
- Finished: 2026-12-21 10:53:37
- Baseline tests: 577 passing, typecheck clean
- opencode version: v2.6.6
- oc-card output: /data/agent-home/agents/tools/reports/20261221/oc-card-1020/

## Cards
| # | Card | Attempt | Visible change | Local result | check-fixes | Notes |
| :-: | :--- | :-: | :--- | :--- | :--- | :--- |
| 1 | [`expressive-routes-6flag-comments`](../expressive-routes-6flag-comments/DESIGN.md) | 1 | no | BUILT, precheck clean | (pending) | `1a29525`; build 192 s, precheck 96 s, wall 310 s |
| 2 | [`real-speed-badge-test-scan-helper`](../real-speed-badge-test-scan-helper/DESIGN.md) | 1 | no | BUILT, precheck clean, uncommitted files saved | (pending) | `fd3020e`; build 393 s, precheck 85 s, wall 496 s; patch: `real-speed-badge-test-scan-helper-uncommitted.patch` |
| 3 | [`quick-tour-q-over-passport`](../quick-tour-q-over-passport/DESIGN.md) | 1 | yes | BUILT, precheck 1 flags (notes), uncommitted files saved | (pending) | `288035c`; build 194 s, precheck 76 s, wall 289 s; patch: `quick-tour-q-over-passport-uncommitted.patch` |
| 4 | [`quick-tour-stage-keyboard`](../quick-tour-stage-keyboard/DESIGN.md) | 1 | yes | BUILT, precheck clean, uncommitted files saved | (pending) | `6304fa1`; build 180 s, precheck 75 s, wall 275 s; patch: `quick-tour-stage-keyboard-uncommitted.patch` |
| 5 | [`voice-mock-budget-unit-test-2`](../voice-mock-budget-unit-test-2/DESIGN.md) | 2 | no | BUILT, precheck clean | (pending) | `ae84301`; build 482 s, precheck 94 s, wall 595 s; last local attempt |

**Left out:** [`autoplay-unlock-skip-mute-click`](../autoplay-unlock-skip-mute-click/DESIGN.md) (needs Vijay's decision: cannot be reproduced as written); [`quick-tour-overlay-guards`](../quick-tour-overlay-guards/DESIGN.md) and [`quick-tour-a11y-focus-trap`](../quick-tour-a11y-focus-trap/DESIGN.md) (need a bigger model).

## Metrics
(`/check-fixes` fills in, next to the 2026-12-19 numbers)

## Lessons
(`/check-fixes` fills in)

## Merge
(`/check-fixes` fills in; Vijay's call)
