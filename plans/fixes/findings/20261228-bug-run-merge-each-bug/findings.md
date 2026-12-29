# Findings: bug-run-merge-each-bug, 2026-12-28

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| G.261228140325 | Stuck card moved out of `plans/fixes/<id>/` before run close wedges the run open | `tools/bug-run.mjs` (`markCards`, `closeRun`) | If a stuck bug's card is no longer in `plans/fixes/<id>/` on the day branch before its run is closed, `do mark`, `do close merged`, and `do close discarded` all refuse, and the run stays open | Move or abandon a stuck card on the day branch while the run is in `notes`, then run `do mark`, `do close merged`, or `do close discarded` | `markCards` and `closeRun` require the card at `plans/fixes/<id>/DESIGN.md` instead of skipping cards already in `shipped/` or `abandoned/` on the day branch |

- **G.261228140325:** `bug-run-merge-each-bug` /check-code re-check 2 (Claude) S10 (Should-Fix, rare), caused by this change (no picture: tool CLI output). Suggested fix: `markCards` and `closeRun` skip a stuck card that is already in `plans/fixes/shipped/` or `plans/fixes/abandoned/` on the day branch, with a test.
