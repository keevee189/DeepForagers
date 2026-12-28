# Fix Spec: a fix that is taken out loses the notes on its card (`taken-out-card-loses-notes`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-27 | *"let n4 be filed as a low priority fix"*. *"Spec approved"* → `Implementation Ready` + commit `spec(taken-out-card-loses-notes): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(taken-out-card-loses-notes): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** `one-branch-by-day` /check-code 2026-12-27 (Nice-to-have N4), `20261227-one-branch-by-day` F1
- **Player impact:** not a bug
- **Priority:** low (Vijay, 2026-12-27)
- **Attached to:** `bug-run-merge-each-bug`

## 1. Problem & Root Cause
When `/check-daily` takes a wrong fix out, its card is opened again, but with the text from before the build. What was written on it since is missing: the builder's notes, `Found` lines, review rows. The code is taken out correctly.

- **When:** tried on `agents@27cc241` with made-up repos:
  - an ordinary single fix, where the build and the archiving are in the same merge: the builder's `Found` line is gone;
  - a bug run where the card was rewritten heavily while archiving (70 lines added): the text from the archiving is gone.
- **Not lost for good:** the text is still in git, in `plans/fixes/shipped/<id>/DESIGN.md` of the commit before the `revert(<id>)` commit. Trying the fix again begins with undoing that commit, which brings the text back. It is missing for whoever reads the open card before that.
- **Cause:** `$AGENT_HOME/agents/tools/night.mjs`, `revertFix`: `git revert` puts the old card back by itself. The current text is kept only if the card conflicts (`checkout --ours`), or if git leaves it in `shipped/`.

## 2. Proposed Fix & Files Touched
Suggestion, not decided:
- Read `plans/fixes/shipped/<id>/DESIGN.md` before the first `git revert`. Afterwards write that text to the open card, and only then add the `Rejected` line.
- The kept text says that the fix is built and archived, so the rows `2a`, `2b` and `Archived` have to go back to `Pending`.
- No card in `shipped/` before the revert: as today.
- Files: `$AGENT_HOME/agents/tools/night.mjs`, `$AGENT_HOME/agents/tools/night.test.mjs`. **They are in the `agents` repo:** merging there needs a separate OK that names it.

## Must-run tests
- `$AGENT_HOME/agents/tools/night.test.mjs`: a single fix with a `Found` line written during the build, archived in the same merge, is taken out: the open card still has the line, has `Rejected`, and is `Exploring`. Fails today.
- The same for a card with 70 lines added while archiving. Fails today.
- After undoing the `revert(<id>)` commit, the card is back in `shipped/` with its full text, and not in `plans/fixes/<id>/`.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — tool only

### Track B — Visual, Simulation & Standards Retrofit
N/A — tool only

### Track C — Process / Tooling (replaces A and B)
- [ ] **Where it lives:** `agents` repo, `tools/night.mjs` and its test, merged into its `main` on a separate OK; this card here.
- [ ] **Who runs it:** Claude and Antigravity, from `/check-daily`, by hand or by the night timer.
- [ ] **What it can change:** the text of the reopened card, in the commit that takes the fix out on `<YYYYMMDD>-feature`.
- [ ] **Trial:** take out a fix of each kind above in a throwaway repo; expected: the full text on the open card, a clean status, and only that fix's code gone.
- [ ] **Undo:** revert the commit in the `agents` repo.

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Tests of the `agents` repo | | | |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(<id>): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/<id>` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
