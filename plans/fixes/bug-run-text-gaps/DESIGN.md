# Fix Spec: Two gaps in the skill texts around `bug-run` (`bug-run-text-gaps`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | | *"Spec approved"* → `Implementation Ready` + commit `spec(bug-run-text-gaps): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(bug-run-text-gaps): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** `bug-run-merge-after-cut` /check-code 2026-12-23 (Nice-to-have N1 and N3)

## 1. Problem & Root Cause
Both in `$AGENT_HOME/agents`, line numbers at `598bdfb`.

**N1.** `skills/run-micro-batch/SKILL.md:100` starts the review of a batch in a new sub-agent on "the large model", without a name. Antigravity gives a sub-agent the parent's model of the moment unless the call names one, so the review could run on Helium.

**N3.** `skills/bug-run/references/finish.md:29`, "Cut short halfway?", does not cover every point at which a `--discard` can be cut off inside step 3. The worst outcome is a needless stop with the user there; no work is lost or wrongly merged.
- Right after `git switch -c`: beginning again fails, because the note's branch exists.
- Cards written but not committed: the changes come along to the run branch, and the script refuses again.
- Note committed, but not on the day branch: it says stop, though only the rest of step 3 is left.
- "That branch" can be read as the run branch, which always has work that is not on the day branch.
- Step 6 needs a command that the script no longer prints.

## 2. Proposed Fix & Files Touched
- **N1:** name the model there: Claude: Opus; Antigravity: `Gemini Neon (Medium)`, in the call.
- **N3:** the reviewer's text: *"**Cut short halfway?** The script then refuses, because the worktree is gone or on `<YYYYMMDD>-bug-run-spec` (the note's branch). Is the note on the day branch, or was there nothing to write: go on from step 4 and skip what is done. Is it committed but not on the day branch: finish step 3. Are there uncommitted changes: stop and say what they are. Is there nothing on the note's branch: `git switch <run>`, `git branch -d` the note's branch, and begin again. For step 6, list the branches with `git branch --list '<run>*'`."*
- Files: `skills/run-micro-batch/SKILL.md`, `skills/bug-run/references/finish.md`.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [ ] **Where it lives:** agents repo, into its `main` on a separate OK that names the repo.
- [ ] **Who runs it:** Vijay, through `/run-micro-batch` and `/bug-run`, in Claude or Antigravity.
- [ ] **What it can change:** nothing new.
- [ ] **Trial:** to be settled; for N3, a discard on a throwaway clone, cut off at each point above.
- [ ] **Undo:** revert the commit in the agents repo.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test $AGENT_HOME/agents/tools/*.test.mjs` | | | |
| Trial | | | |
| Local checkpoint commit (`fix(bug-run-text-gaps): implemented`) | | | |
| `/check-code <base-branch> plans/fixes/bug-run-text-gaps` | | | |
| `/check-ui` | N/A — nothing shipped changed | | Process only |
