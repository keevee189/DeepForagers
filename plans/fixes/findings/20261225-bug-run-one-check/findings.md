# Findings: bug-run-one-check, 2026-12-25

The reviewer's folder: `$AGENT_HOME/scratch/claude/20261225-review-bug-run/`.

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | Check too narrow after an undo by hand | `tools/bug-run.mjs`, `do check` | If an undo was solved by hand wrongly and another bug is then repaired, the check names only that repair. The leftover is in its diff, but nothing points at it | `q6.sh` in the reviewer's folder | `do check` does not ask what else came after the last check |
| F2 | Advice that cannot be followed | `tools/bug-run.mjs`, `do clear`; `finish.md` | An undo solved by hand but committed without the merge's name: the advice is to revert again, and git says *nothing to commit* | `q5.sh` in the reviewer's folder | An empty commit with the right line is the way on; the text does not say so |
| F3 | Report begins with another line than the spec says | `tools/bug-run.mjs`, the run's report | The line the spec wants first is the third | Open the report of a finished run | The title comes first |

- **F1:** `bug-run-one-check` trial S5, caused by this change. No picture: a script or its text
- **F2:** `bug-run-one-check` trial N4, caused by this change. No picture: a script or its text
- **F3:** `bug-run-one-check` trial N2, caused by this change. No picture: a script or its text
