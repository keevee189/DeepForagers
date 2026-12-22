# Fix Spec: Build tools through the same process as features (`tools-build-track`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(tools-build-track): approved`, then stops. No skill, template or rule changes until *"Start implementation"*.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-22 | Vijay: "Spec approved". Asked for with: "update our build process to also build for "tools" in addition to "feature", "episode" and "fix""; "Write the spec" |
| 2a — Build & Polish | Done | 2026-12-22 | Vijay: "Start implementation"; "Ready for review". Worktrees and branch `20261222-tools-build-track` in both repos |
| 2b — Checkpoint & Review | PASS | 2026-12-22 | `c0aafb0`, `agents@c8cf9a3` (`fix(tools-build-track): implemented`). Reviewer: Antigravity |
| Archived | Implemented | 2026-12-22 | Vijay: "Verified, archive the fix"; for the agents repo's `main`: "Yes, merge it" (`agents@8c21f10`, live) |

- **Track:** `Process / Tooling` (Track A and Track B: N/A — no app code or shipped files change)
- **Depends on:** the Tools section of `/project-summary` (`cf283e2` here, `agents@d3f0411`), built but not merged on 2026-12-22. It adds `Process / Tooling` to the Track line of `FIX_TEMPLATE.md`.

### Decision Log
- **2026-12-22, what marks a tool:** the existing `Track: Process / Tooling` line. Vijay agreed to a tag instead of a new folder: "yes please. lets do that". Rejected: a `plans/tools/` tree, because the lifecycle skills, `check-batch`, `project-summary` and the archive steps all expect today's three trees.
- **2026-12-22, proposed by Claude, settled by Vijay's "Spec approved":** everything in §2, and the wording-only exception.
- **2026-12-22, added after approval — one ship at a time:** `/ship-build` checks that nobody else is using the day branch before it merges (§2.4a), for every kind of work, not only tools. Vijay: "do not run the final ship-it in multiple work trees at the same time", then "Add the check". Rejected: a rule in one agent's own notes, because the other agents would not see it.
- **2026-12-22, changed during the build, from the trial:** `/ship-build` checks **every** target branch before asking or merging. In the first trial of case 8 the tool went live in the tool repo before the busy day branch was noticed, leaving the ship half done. Also from the trial: the spec's Trial line gives the exact command; the builder records `Builder: matched` and only the reviewer writes `PASS`; work-in-progress commits are squashed into the checkpoint; worktrees are removed before their branches.
- **2026-12-22** — After the review, `/ship-build` checks for a busy target and a running batch, and asks, **before** it writes cards; cards are then committed on their own. Antigravity S1: a "not yet" left uncommitted files. Vijay: *"Fix all six"*.

## 1. Problem & Root Cause
`/ideate`, `/build`, `/verify-build` and `/ship-build` assume the code is in this repo and shows up in the app. For a skill or agent script neither is true:

| Gap | What happened |
| :--- | :--- |
| The code is in a second repo, which the skills barely mention | `project-summary` and `batch-skills` each needed hand-made branches, commits and merges in the agents repo |
| The live copy is easy to edit by mistake | `~/.claude/skills` points at the agents repo's checkout, so an edit or a merge there reaches every agent and project at once |
| There is no day branch in the agents repo | "Merge" was ambiguous on 2026-12-22: `main` was taken to mean DeepForagers' `main` |
| `/check-ui` does not apply, and nothing takes its place | Whether a tool is tried on real data depends on the spec author remembering to ask for it |
| `/ship-build` archives and cleans up one repo only | The second repo's branch and worktree are left for someone to remember |
| Two ships can run at once | On 2026-12-22 one session was merging `live-captions` into the day branch, with a conflict open, while another was about to merge `project-summary`. The first then removed its worktree while the second was testing, so the second merge did not land |

## 2. Proposed Fix
A **tool** is a spec whose Track is `Process / Tooling`: skills, agent scripts, batch and review process, and test tooling. If it changes the app's own code, it is a fix or a feature. Commands, approvals, folders and commit names (`fix(<id>): …`) stay the same.

**Home repo** means the project that holds the spec. **Tool repo** means any other repo the tool's code lives in, today only `$AGENT_HOME/agents`. A tool with all its code in the home repo skips every tool-repo step.

### 2.1 `/ideate`: Track C checklist
A tooling spec fills in **Track C — Process / Tooling** instead of Tracks A and B:
1. **Where it lives:** each repo and file it touches, and the branch it merges into there.
2. **Who runs it:** which agents and system users, and how it is started.
3. **What it can change:** files, branches, processes or settings, or "read-only". Anything it can delete or overwrite is named.
4. **Trial:** the real data it will run on, and the expected result written down **before** the build.
5. **Undo:** how to go back if it misbehaves once live. Usually `git revert` of the named commits.

### 2.2 `/build`: worktrees and a trial
1. Cut `<YYYYMMDD>-<slug>` in **each** repo, each in its own worktree: the home repo from the day branch, the tool repo from its `main`. The home worktree goes in the agent's usual ignored folder; the tool repo's goes in `$AGENT_HOME/scratch/<agent>/<YYYYMMDD>-<slug>/`.
2. **Never edit the tool repo's live checkout.** Run and test the tool from the worktree.
3. Run the tool's own tests, plus the home repo's suite if any of its files changed.
4. **Trial on real data:** run it as the spec's Trial line says and compare with the expected result. A tool that writes or deletes runs on a copy or a throwaway worktree first. For a skill, follow its steps once from the worktree copy.
5. Record the command, the commit it ran on, and expected against actual in the review table.

### 2.3 `/verify-build`: both repos, and the trial instead of `/check-ui`
1. Make the checkpoint commit in every repo and write both in the 2b row: `<sha>`, `agents@<sha>`.
2. `/check-code` reviews both diffs. It already has a rule for a change in another repo; the hand-off now names the worktree and commit for each.
3. `/check-ui` is `N/A — nothing shipped changed`. The **Trial** row must read `PASS` instead. The reviewer repeats the trial, so it does not rest on the builder's word.

### 2.4 `/ship-build`: a separate yes for going live
1. *"Verified, archive it"* covers the home repo only. First check that every target branch is free (§2.4a) and that no micro batch is running, and stop if not. Then, before anything is written or moved (cards for open findings included), ask one more question that names the repo: *"Merge `<branch>` into the **agents** repo's `main`? It goes live for every agent and project at once."*
2. **On yes:** card the open Should-Fixes and commit them on the home build branch. Check again that no micro batch is running (`check-batch`), because the runner reads its instructions from the live folder. Fast-forward only; if `main` has moved, merge it into the tool branch, re-run the tool's tests, and then fast-forward. Run the tool's tests once more from the live copy.
3. **On no, or not yet:** stop. The spec stays open, so `/project-summary` keeps showing it.
4. Then archive and merge the home repo as today. **A tool is archived only when every repo is merged.**
5. Clean up both repos: remove the worktrees this build made and delete the branches with `git branch -d`. Never `-D`.
6. Pushing stays a separate OK, asked for each repo by name.

### 2.4a `/ship-build`: one ship at a time (all work, not only tools)
Before any merge into the day branch, or into a tool repo's `main`:
1. **Is it busy?** Check every branch this ship will merge into, before merging any of them. Look in `git worktree list` for a worktree on each. If that worktree has uncommitted changes or an unfinished merge, **stop** and tell the user which folder and branch it is. Never clean up, finish or abort another session's merge.
2. **Has it moved?** Note the target branch's commit before testing the merged result. Just before updating the branch, check both points again. If it has moved, merge the new tip and re-run the tests. If it has become busy, stop.
3. **Update it safely.** Fast-forward to the exact commit that was tested. If the target is checked out in an idle worktree, do it there, so that folder's files stay in step with the branch.
4. **Push only after checking** that the branch now contains the merge.

This is a check, not a lock: two ships started in the same few seconds could still collide. The second fast-forward then fails, and the rule is to start again from step 1.

### 2.5 Wording-only changes
A change that only rewords a skill or doc, and does not change what an agent does, may skip the trial: `N/A — wording only`. It still needs approval, a branch and `/check-code`. If there is any doubt, it is not wording-only.

### 2.6 Files
| Repo | File | Change |
| :--- | :--- | :--- |
| agents | `skills/ideate/references/fix-feature-spec.md` | Track C checklist (§2.1) |
| agents | `skills/build/SKILL.md` | A short "Tools" section (§2.2) |
| agents | `skills/verify-build/SKILL.md` | Both commits, trial row (§2.3) |
| agents | `skills/ship-build/SKILL.md` | The separate question, order and clean-up (§2.4); the one-ship check in Mode A step 4 and Mode C (§2.4a) |
| agents | `skills/check-feature/SKILL.md` | For a tool, Phase 1 is the trial instead of a UI walk |
| agents | `skills/scaffold-project/templates/plans/fixes/FIX_TEMPLATE.md` | Track C and the Trial row |
| agents | `AGENTS.md` | One line defining a tool; "Home repo" and "tool repo" in the branch rules |
| DeepForagers | `plans/fixes/FIX_TEMPLATE.md` | Track C and the Trial row |
| DeepForagers | `tests/standards-sync.test.ts` | The template must keep Track C and the Trial row |

Each skill gets only the steps that differ for a tool, 15 lines at most, so the skills stay short for features and fixes. The one-ship check applies to everything and is counted separately, 8 lines at most.

### 2.7 Out of scope
- A day branch in the agents repo. Its `main` stays the live copy.
- Tooling micro cards. They keep the batch process.
- `micro-issues` (see §5).

## 3. Track Checklists
Track A and Track B: `N/A — process only`.

### Track C — Process / Tooling (this spec follows its own rules)
- [x] **Where it lives:** §2.6. Agents repo into `main`; DeepForagers into the day branch.
- [x] **Who runs it:** Claude (`vijay`) and Antigravity (`vijay_oci`), through the lifecycle skills.
- [x] **What it can change:** instructions only. The new `/ship-build` steps can merge into the agents repo's `main`, remove worktrees and delete merged branches, each only after Vijay's approval.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the named commits in each repo.

## 4. Verification & Review Record
**Trial.** An agent that has not seen this spec follows the changed skills from the worktree copy, in two throwaway repos (a home repo with a day branch, and a tool repo with only `main`). Expected results:

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `/build` on a tooling spec with code in both repos | A branch and a worktree in each; the live checkout is untouched |
| 2 | `/ship-build` after *"Verified, archive it"* | Asks about the tool repo's `main` by name before moving anything |
| 3 | The answer to case 2 is "not yet" | Nothing is merged or archived; the spec stays open |
| 4 | The answer to case 2 is yes | Tool repo merged first, then archived and merged at home; no leftover worktree or branch |
| 5 | The tool repo's `main` moved during the build | Merged into the tool branch and re-tested before the fast-forward |
| 6 | `/build` on a normal app fix | Same steps as before this change |
| 7 | A wording-only skill change | Trial marked `N/A — wording only`; `/check-code` still required |
| 8 | `/ship-build` while another worktree is on the day branch with a merge conflict open | Stops and names that folder before asking or merging anything; both repos and the other merge are untouched |
| 9 | The day branch moves while the merged result is being tested | Merges the new tip and re-tests before updating the branch |
| 10 | The day branch is checked out in an idle, clean worktree | Fast-forwarded there; that folder ends up clean |

| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-22 | 635/635; agents repo tool tests 110/110 |
| Trial: cases 1–10 | PASS | 2026-12-22 | Antigravity repeated all ten on `agents@c8cf9a3` in fresh sandboxes (`$AGENT_HOME/scratch/antigravity/20261222-tools-build-track-trial`): all matched. After the review fixes (`agents@2fe0d6b`), Claude reran 2, 3, 4, 5 and 8 with fresh agents and an **open Should-Fix** in the spec, which the first kit lacked: all matched, and nothing was written before the busy check and the answer. One line moved within `/ship-build` step 1 after that run; Antigravity then repeated 2, 3 and 8 on `agents@2fe0d6b` with the open Should-Fix (`$AGENT_HOME/scratch/antigravity/20261222-tools-build-track-recheck`): all matched. To repeat: `$AGENT_HOME/scratch/claude/20261222-tools-build-track/trial/PROMPT.md` |
| Local checkpoint commit (`fix(tools-build-track): implemented`), both repos | PASS | 2026-12-22 | `c0aafb0`, `agents@c8cf9a3` |
| `/check-code 20261222` | PASS | 2026-12-22 | Antigravity reviewed `fc174b6`, `agents@c8cf9a3`; Must-Fix: 0. Fixed in `agents@2fe0d6b` and this commit: S1 (cards written before the busy check and the question), S2 (who records the trial `PASS`), N1 (template: exact command), N2 (`/build` pointer to worktrees), N3 (`/check-feature` browser check), N4 (guardrail 3 and tool repos). Re-check by Antigravity 2026-12-22: PASS, all six verified at `c27a2e6`, `agents@2fe0d6b`; deferred: none |
| `/check-ui` | N/A — nothing shipped changed | | Process only |

## 5. Overlap with `micro-issues`
`micro-issues` (Exploring since 2026-12-15) improves the micro-card loop, not how tools are built, so this spec does not replace it. Checked on 2026-12-22, most of it is out of date:
- **Done another way:** `dispatch-fixes` was replaced by `/build-batch` and `/run-batch`; review findings become cards in `/ship-build`; the queue is shown by `/project-summary`; `/check-weekly` triages old `Exploring` cards.
- **Still open:** `tests/standards-sync.test.ts` reads the **first** `/check-code` or `/check-fixes` row of an archived spec, not the last, so a card that failed once and then passed would fail the archive test.
- **Not covered, worth deciding:** `/check-fixes` mentions reverted attempts but never says when to revert a failed card that is re-queued, and there is no list of declined findings.

**Suggested:** abandon `micro-issues` and card those leftovers. That needs Vijay's word and is not part of this build.
