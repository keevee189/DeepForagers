# Batch 20261221-micro-night-1
- **State:** Reviewed
- **Result:** Passed — 5 of 5 passed, 0 failed, 0 not run
- **Ran by:** Antigravity (vijay_oci)
- **Reviewed by:** Claude (vijay)
- **Status:** Reviewed 2026-12-21, all five PASS. Merged into `20261221` as `ec87a0c`; cards archived 2026-12-21, Vijay: "verified, archive the batch". Cards: Vijay, 2026-12-21: "Spec approved". Batch file: Vijay, 2026-12-21: "sounds good. put it on the daily branch."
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
| 1 | [`expressive-routes-6flag-comments`](../../shipped/expressive-routes-6flag-comments/DESIGN.md) | 1 | no | BUILT, precheck clean | PASS | `1a29525`; build 192 s, precheck 96 s, wall 310 s |
| 2 | [`real-speed-badge-test-scan-helper`](../../shipped/real-speed-badge-test-scan-helper/DESIGN.md) | 1 | no | BUILT, precheck clean, uncommitted files saved | PASS | `fd3020e`; build 393 s, precheck 85 s, wall 496 s; patch: `real-speed-badge-test-scan-helper-uncommitted.patch` |
| 3 | [`quick-tour-q-over-passport`](../../shipped/quick-tour-q-over-passport/DESIGN.md) | 1 | yes | BUILT, precheck 1 flags (notes), uncommitted files saved | PASS | `288035c`; build 194 s, precheck 76 s, wall 289 s; patch: `quick-tour-q-over-passport-uncommitted.patch` |
| 4 | [`quick-tour-stage-keyboard`](../../shipped/quick-tour-stage-keyboard/DESIGN.md) | 1 | yes | BUILT, precheck clean, uncommitted files saved | PASS (fixed: focus ring) | `6304fa1`; build 180 s, precheck 75 s, wall 275 s; patch: `quick-tour-stage-keyboard-uncommitted.patch` |
| 5 | [`voice-mock-budget-unit-test-2`](../../shipped/voice-mock-budget-unit-test-2/DESIGN.md) | 2 | no | BUILT, precheck clean | PASS | `ae84301`; build 482 s, precheck 94 s, wall 595 s; last local attempt |

**Left out:** [`autoplay-unlock-skip-mute-click`](../autoplay-unlock-skip-mute-click/DESIGN.md) (needs Vijay's decision: cannot be reproduced as written); [`quick-tour-overlay-guards`](../quick-tour-overlay-guards/DESIGN.md) and [`quick-tour-a11y-focus-trap`](../quick-tour-a11y-focus-trap/DESIGN.md) (need a bigger model).

## Metrics
| Card | Build s | Precheck s | Wall s | Precheck rounds | Flags r1 | False flags | Big-model lines | Whole-file reads | Lines (+/-) | Build tok | Tok/s |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- | ---: | ---: |
| expressive-routes-6flag-comments | 192 | 96 | 310 | 1 | 0 | 0 | 0 | 0 | +15/-3 | 4406 | 37.3 |
| real-speed-badge-test-scan-helper | 393 | 85 | 496 | 1 | 0 | 0 | 0 | 0 | +13/-21 | 11050 | 35.0 |
| quick-tour-q-over-passport | 194 | 76 | 289 | 1 | 1 | 1 | 0 | 0 | +19/-1 | 4418 | 36.5 |
| quick-tour-stage-keyboard | 180 | 75 | 275 | 1 | 0 | 0 | 7 | 0 | +28/-2 | 4586 | 36.5 |
| voice-mock-budget-unit-test-2 | 482 | 94 | 595 | 1 | 0 | 0 | 0 | 0 | +38/-0 | 10980 | 28.4 |

Run: 33 min for five cards. Batch tip after check-fixes: build and typecheck OK, 583 pass, 0 fail (577 + 6 new). Each card's test was broken on purpose and failed.

**Next to 2026-12-19** (eight builds of seven cards):

| | 2026-12-19 | 2026-12-21 |
| :--- | :--- | :--- |
| Builds that ended in a PASS | 5 of 8 | 5 of 5 |
| PASS with no fix in review | 1 of 8 | 4 of 5 |
| Build time, median | about 820 s | 194 s |
| Build time, slowest | 2400 s (timeout, twice) | 482 s |
| `voice-mock-budget-unit-test` | 1339 s, FAIL (vacuous) | 482 s, PASS |

This does not say which change helped: the cards are smaller and proven beforehand, and the test files, `fix-bug` rules, opencode version and time cap all changed too. Peak context is missing: the run belongs to another system user, whose opencode database this review cannot read.

## Lessons
Drafts, nothing installed yet:
1. **`fix-bug.md` rule 8:** in 3 of 5 cards the worker committed first and filled in the Review row afterwards. That is all the "uncommitted files" were; no code was lost. Say: fill in the row **before** `git add`, and include the card's `DESIGN.md` in the `git add`.
2. **`oc-card.mjs`:** when the only leftover is the card's own `DESIGN.md`, report "review row not committed", so a forgotten code file stands out.
3. **`precheck.md` (false flag):** `quick-tour-q-over-passport` reported "1 FLAGS" for a check it had marked NOTE. Say: if no row says FLAG, the last line must be CLEAN and there is no "For fix-bug" list.
4. **Card rule (micro README), my card's fault:** a card that makes something focusable must name the focus style and allow its stylesheet. `quick-tour-stage-keyboard` put CSS out of scope, but the browser's default ring could not be seen. No unit test or reference fix would have shown this, only the browser check.
5. **Card rule (micro README):** a mutation check must still compile. Both test-only mutations left something unused, so typecheck failed and the worker had to run the compiled test by hand. Give a mutation that keeps the name in use.
6. **Reviewing another agent's worktree:** git refuses to work in a worktree owned by another system user. This review was done in a private clone and handed over as a branch. The batch skills need a rule for this.

## Merge
Vijay's call. The review is on `20261221-micro-night-1-review`, which contains the whole batch branch. The daily branch has moved since the batch started, so this is a normal merge, not `--ff-only`. From the main folder, on `20261221`:

```bash
git merge --no-ff 20261221-micro-night-1-review
```
