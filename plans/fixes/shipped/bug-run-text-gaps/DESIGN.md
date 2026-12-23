# Fix Spec: `bug-run` in Antigravity uses the built-in `self`, and two gaps in the texts (`bug-run-text-gaps`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(bug-run-text-gaps): approved`, then stops. The folder keeps its first name, so that links to it still work.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-23 | *"Spec approved"* |
| 2a — Build & Polish | Done | 2026-12-23 | *"/build"* |
| 2b — Checkpoint & Review | PASS | 2026-12-23 | `4e97d50`, `agents@24254c1`, review fixes `agents@e2ba1cc` |
| Archived | Implemented | 2026-12-23 | *"Verified, archive it"*; agents repo: *"Yes, merge agents"* (`agents@e2ba1cc`) |

- **Track:** `Process / Tooling`
- **Source:** Part B of the `bug-run-merge-after-cut` trial, with Vijay, 2026-12-23; and its /check-code (Nice-to-have N1 and N3)

## 1. Problem & Root Cause
Line numbers are those of the agents repo at `598bdfb`.

### 1.1 The two Antigravity agent files don't work
Measured by Vijay in Antigravity on 2026-12-23 as `vijay`, in a throwaway clone, preset *Auto*, parent on `Gemini Neon (Medium)`. Models as logged in the transcripts.

| Tried | Result |
| :--- | :--- |
| `bug-builder` and `bug-checker` through links in `~/.gemini/config/agents/` | Both load and read the shared rules |
| `bug-builder`, called with `Gemini Helium (Medium)` | Ran on Neon: the name in the call was ignored |
| `bug-builder` told to build, test and commit | Stuck: it had no shell and no edit tools |
| A file with `model: Gemini Helium (Medium)` | Not found; most likely such a name is not accepted there |
| Built-in `self`, called with `Gemini Helium (Medium)` or `Gemini Neon (Medium)` | Ran on exactly that model, with a shell; loaded `check-code` and `check-ui` |
| `sleep 60` in the background | Its end woke the parent |

`self` is a copy of the calling agent, with the same tools ([docs](https://antigravity.google/docs/subagents.md)).

### 1.2 Nothing tells an agent how to get out of Antigravity's sandbox
Inside the sandbox, `.git` is read-only, so no agent can commit there. `npm` and the browser failed too, because the clone's `node_modules` points outside the project. The Helium builder gave up. The Neon checker ran the same commands again with `BypassSandbox: true`, and they worked. With one sentence of instruction Helium did the same for `git switch -c`, `commit`, `switch`, `merge --no-ff`, `branch -d` and `npm test`. **No Allow button appeared in any of these tests.**

Antigravity's built-in browser is a sub-agent of its own (`browser`), and our rules forbid starting any. The checker used Playwright instead.

### 1.3 Two gaps from the review
- **N1.** `skills/run-micro-batch/SKILL.md:100` starts the review of a batch on "the large model", without a name. In Antigravity it could run on Helium.
- **N3.** `skills/bug-run/references/finish.md:29`, "Cut short halfway?", does not cover every point at which a `--discard` can be cut off inside step 3: right after `git switch -c`; with cards written but not committed; with the note committed but not on the day branch. "That branch" can be read as the run branch. Step 6 needs a command that the script no longer prints. The worst outcome is a needless stop.

## 2. Proposed Fix & Files Touched

### 2.1 `self` instead of our own files
- **Delete** `skills/bug-run/agents/antigravity/`. The shared rules and `agents/claude/` stay as they are.
- **`do next`** for a run started by Antigravity prints `Sub-agent: self, model <exact name> (name it in the call)`. The prompt it prints begins with one more line: *"First read `/data/agent-home/agents/skills/bug-run/agents/<bug-builder or bug-checker>.md` in full and follow it. If you cannot read it, stop with `stuck`."* For Claude nothing changes.
- **`ready.md`, `prepare.md`, `verify-build/SKILL.md`:** in Antigravity the sub-agent is `self`, with that first line and the model named. `run-micro-batch/SKILL.md` too, without the first line (N1). There, Claude's model is named as well: Opus.
- **Nothing to set up** for Antigravity any more, for `vijay` or `vijay_oci`.

### 2.2 The sandbox
- **In both shared rules files, in `bug-run/SKILL.md` for the parent of every operation, and, in slightly other words, in `run-micro-batch/SKILL.md` for the parent and its reviewer:** *"In Antigravity, if a command fails because of the sandbox (`Read-only file system`, or something missing that is there), run that same command once more with `BypassSandbox: true`. Only that command, and never one these rules or `AGENTS.md` forbid."*
- **The one exception to "Start no sub-agents":** Antigravity's `browser`, to look at the app. If it can't be started, use Playwright and say so in the report.
- **No allow rules and no other preset.** *Turbo* would switch the sandbox off for everything.

### 2.3 `ready.md`
- **The timer:** drop "nobody has tried yet". The two-hour limit counts in Antigravity too.
- **The preflight finds this kind of problem before "You can go":** each builder call also runs `npm run build` and makes an empty commit, on the throwaway branch `<run>-preflight`, before the parent merges and deletes that branch. A preflight sub-agent that cannot commit means: do not start. A throwaway branch that is there already is used again, and the merge is taken back to the commit noted before it.

### 2.4 `finish.md` (N3)
*"**Cut short halfway?** The script then refuses, because the worktree is gone or on `<YYYYMMDD>-bug-run-spec` (the note's branch). Is the note on the day branch, or was there nothing to write: go on from step 4 and skip what is done. Is it committed but not on the day branch: finish step 3. Are there uncommitted changes: stop and say what they are. Is there nothing on the note's branch: `git switch <run>`, `git branch -d` the note's branch from a checkout of the day branch, and begin again. For step 6, list the branches with `git branch --list '<run>*'`."*

### 2.5 Files
- **Agents repo:** `skills/bug-run/agents/` (two changed, two deleted), `skills/bug-run/SKILL.md`, `skills/bug-run/references/ready.md`, `prepare.md` and `finish.md`, `skills/verify-build/SKILL.md`, `skills/run-micro-batch/SKILL.md`, `tools/bug-run.mjs`, `tools/bug-run.test.mjs`.
- **DeepForagers:** this spec, and the Part B row of `plans/fixes/shipped/bug-run-merge-after-cut/DESIGN.md`.
- **Right after the merge:** delete `bug-builder.md`, `bug-checker.md` (links) and `model-test.md` from `/home/vijay/.gemini/config/agents/`.

**Out of scope:** any other change to how a run works; the four trial bugs.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-bug-run-text-gaps`, into its `main` on a separate OK that names the repo. DeepForagers, same branch name, into the day branch.
- [x] **Who runs it:** Vijay, through `/bug-run` and `/run-micro-batch`, in Claude (`vijay`) or Antigravity (`vijay` first, then `vijay_oci`).
- [x] **What it can change:** Antigravity's sub-agents may run a command outside the sandbox after it failed inside, with the user's own rights. Antigravity still checks each one and can still ask. What the rules forbid (push, `main`, force-delete, other ports) is only a written instruction there, as before.
- [x] **Trial:** §4.
- [x] **Undo:** revert the commit in the agents repo.

## 4. Trial
Written before the build. **Part A** by the builder, repeated by the reviewer, on throwaway clones in `$AGENT_HOME/scratch/claude/<YYYYMMDD>-bug-run-text-gaps/`. **Part B** by Vijay in Antigravity, before the merge: one block to paste, which reads the rules from the worktree copy.

| # | Part | Case | Expected |
| :-- | :-- | :--- | :--- |
| 1 | A | `do next` through build, checks and repair, for a run started by Antigravity | Always `self`; Helium for the build, Neon for the rest; the prompt begins with the right rules file |
| 2 | A | The same for a run started by Claude | Exactly the text of today |
| 3 | A | A `--discard` cut off at each of the points in N3, then the new paragraph followed | Each one ends closed, or stops with the reason; nothing is lost |
| 4 | B | The preflight of `ready.md` in the throwaway clone: `self` as builder on Helium and on Neon, and as checker on Neon | The models as named; build, commit, server and browser work; no Allow button |
| 5 | B | The checker opens the app | It says whether it used `browser` or Playwright |

## 5. Decision Log
| Date | Decision | Rejected | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-23 | The built-in `self` in Antigravity | A `tools` list in our own files | `self` was tried and works. A misspelled tool can hang a sub-agent, there is no full list of names, and the model named in the call was ignored |
| 2026-12-23 | A written rule for leaving the sandbox, one command at a time | Allow rules; the preset *Turbo* | No Allow button appeared: *"i did not click on anything at all. it did it all by itself"* |
| 2026-12-23 | First for `vijay`, then `vijay_oci` | Both at once | *"lets get everything working for vijay first and i will do the same for vijay_oci"* |
| 2026-12-23 | In the preflight, each sub-agent starts and stops its own server, and the throwaway branch is merged and removed after a failure too | The old text, where the parent stops its server and then asks the others to open the app | Without a server there is nothing to open, and a branch with commits cannot be deleted safely (build) |
| 2026-12-23 | After the review: the preflight goes back to a noted commit, not `HEAD~1` (S1), and reuses a branch left by a cut-off try (S2); the note's branch is deleted from a checkout of the day branch (S3, changes the approved text of §2.4); the sandbox rule moves from `ready.md` to `SKILL.md`, and also into `run-micro-batch` (S4) | Carding them | One sentence each, in the texts this change rewrites. Vijay was told that this changes §2.2 and §2.4, and that archiving would count as his OK: *"Verified, archive it"* |
| 2026-12-23 | All in this open card | A new spec | One approval and one review |

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test $AGENT_HOME/agents/tools/*.test.mjs` | PASS | 2026-12-23 | 228 pass, from the worktree copy at `agents@24254c1`. With tests for the printed sub-agent, model and first prompt line of each agent |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-23 | 649 pass |
| Trial, Part A (§4; replaces the browser check and `/check-ui`) | PASS | 2026-12-23 | Repeated by the reviewer: cases 1-3 matched at `agents@24254c1` (`tools/` unchanged since). At `agents@e2ba1cc`: `switched`, `switched --moved`, `committed --moved` and the four preflight cases matched; also `switched` with the day branch moved before the cut (S3), which the old text fails |
| Trial, Part B | PASS (per Vijay) | 2026-12-23 | No Allow button: *"No button"*. Cases 4 and 5, run by Vijay in Antigravity as `vijay`, see the record below |
| Local checkpoint commit (`fix(bug-run-text-gaps): implemented`) | PASS | 2026-12-23 | `4e97d50`, `agents@24254c1` |
| `/check-code 20261223 plans/fixes/bug-run-text-gaps` | PASS | 2026-12-23 | Reviewed `59ef9d4`, `agents@24254c1`; re-check at `5bcc814`, `agents@e2ba1cc`; Must-Fix: 0; S1 to S4, N2 and N3 fixed. S5: Vijay agreed to both text changes (Decision Log). N1 (one line in four files, not compared by a test) left as it is |
| `/check-ui` | N/A — nothing shipped changed | | Process only |

### Trial record, Part A (builder, 2026-12-23, `agents@24254c1`)
In `$AGENT_HOME/scratch/claude/20261223-bug-run-text-gaps/`, each on its own new clone of DeepForagers with made-up bugs, through the real command line. Delete `clone-<name>` before a repeat. The full output is in `out-*.txt`.

| Case | Command | Expected | Actual |
| :--- | :--- | :--- | :--- |
| 1 | `node trial.mjs next antigravity` | Always `self`; Helium builds, Neon does the rest; the right rules file first | Matched, for build, both checks, repair and re-check |
| 2 | `node trial.mjs next claude`, and again with `/data/agent-home/agents` as the last word (the live tool, `598bdfb`) | The same text | Matched: `diff` of the two outputs is empty |
| 3 | `node trial.mjs discard <switched \| written \| committed \| on-day \| worktree-gone \| nothing-to-write>` | Closed, or stopped with the reason; nothing lost | Matched: `written` stops and names the uncommitted card; the other five end `discarded`, with the note on the day branch (none for `nothing-to-write`), the fix not on it, and the run branch kept |

Case 3 leaves out the `npm` commands of step 3, as the note only holds cards.

**Again after the review fixes, `agents@e2ba1cc`:** case 3 at all six points, and once more with `--moved` (another ship reaches the day branch after the cut): all matched. `--moved` does not show S3, which needs the day branch to move *before* the note's branch is cut. The reviewer tested that: the new text ends `discarded`, the old one is refused. The git part of the preflight, `bash trial-preflight.sh <normal | no-parent-commit | cut-short | one-builder>`: a finished fix on the run branch is kept each time, and the throwaway branch is gone. Cases 1 and 2 stand: `tools/` has not changed since.

### Trial record, Part B (Vijay, 2026-12-23, `agents@24254c1`)
In the throwaway clone `$AGENT_HOME/scratch/claude/20261223-bug-run-part-b/clone`, parent on `Gemini Neon (Medium)`, following step 5 of `ready.md` from the worktree copy. Checked against the reports in the clone, its git log, and Antigravity's transcripts.

| Case | Sub-agent | Model in the transcript | Result |
| :--- | :--- | :--- | :--- |
| 4 | `self` as builder | `gemini-helium-medium` | Rules read; build, commit (`ad85216`), server and browser work |
| 4 | `self` as builder | `gemini-4-neon-medium` | The same (`97e0dec`) |
| 4 | `self` as checker | `gemini-4-neon-medium` | Rules read; `git status`, server and browser work |
| 5 | all three | | Opened the app with `browser`, and said so |

In the sandbox, `npm run build`, `git commit`, the server and `fuser` failed. Each one worked on its one repeat with `BypassSandbox: true`. The parent merged the preflight branch, deleted it and took the merge back; the run branch ended where it began.
