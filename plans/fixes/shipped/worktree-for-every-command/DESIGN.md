# Fix Spec: Every piece of work in its own worktree (`worktree-for-every-command`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(worktree-for-every-command): approved`, then stops.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-25 | *"Spec approved"* (draft: *"fine. but it is a good cleanup anyways"*) |
| 2a — Build & Polish | Done | 2026-12-25 | *"i think you can build them all"* |
| 2b — Checkpoint & Review | PASS | 2026-12-25 | *"Verify all three"* · built by Opus 5.6 · Commit (`fix(worktree-for-every-command): implemented`): `21bfc3c`, `agents@30fc07b`; after the review `agents@86d9777`; with `/check-features` and `--branch` from `main` taken in: `agents@8ccdc0c`, all tool tests 307/307, home 778/778 |
| Archived | Done | 2026-12-26 | *"can we bring all of your changes in now :)"* · live: `agents@02aba1b` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-25: *"now i do not like this anymore, our bug-run process is so much better"*

## 1. Problem & Root Cause
`/ideate` and `/build` switch the **main folder** to their branch. So only one piece of work can happen there, everyone else sees its half-done files, and nobody can merge until it is finished. On 2026-12-25 `mobile-panels` was built that way, uncommitted, while other work was going on in the same folder.

`bug-run`, tools and the weekly check already work in worktrees of their own. Features, episodes, fixes and specs do not.

## 2. Proposed Fix & Files Touched

### 2.1 The rule
- **The main folder stays on the daily branch, and clean.** Nobody writes specs or code there.
- **Every piece of work gets its own worktree and its own branch,** cut from the daily branch:

| Step | Worktree and branch | When it goes away |
| :--- | :--- | :--- |
| `/ideate`, from its first file | `<YYYYMMDD>-<slug>-spec` | after *"Spec approved"* or parking, once it is merged |
| `/build` | `<YYYYMMDD>-<slug>` | in `/ship-build`, once it is merged |
| `/verify-build`, `/check-feature`, `--answer` | go on in the build's worktree | – |

- Branch names, approvals, *"archive it"* and *One Ship at a Time* stay as they are.
- **Exceptions,** as today: the merge gate and its record, `merge-main`, the weekly goals and the micro batch file are done on the daily branch in the main folder.

### 2.2 One script for the worktree
`tools/worktree.mjs` in the agents repo, made from the function that `bug-run` already has (`addWorktree`); `bug-run` then uses it too.

- **`add <branch>`** `[--agent claude|antigravity]`
  - Makes the worktree in `.claude/worktrees/` or `.gemini/worktrees/`, from the daily branch, and links `node_modules` and `.env` if they exist.
  - Prints the path.
  - The branch exists without a worktree (an old draft): checks that branch out in a new worktree.
  - The branch has a worktree already: changes nothing, prints its path, and says whether it is clean. The agent goes on there only if this is the work the user asked for; if there are uncommitted changes that it did not make, it asks first.
- **`remove <branch>`** works only if the worktree is clean, has no unfinished merge, and the branch is merged into the daily branch. It uses `git worktree remove` and `git branch -d`, never force. Otherwise it changes nothing and says why.

### 2.3 Trying it out before the merge
- **`:8123` is Vijay's.** No agent starts, stops or checks it. At the end of `/build`, the agent names the worktree and gives the command to start `:8123` from there.
- **Or he asks the agent for a server.** It starts one on its own port, from the worktree, and gives the link.

### 2.4 At the merge
1. The agent stops its own server, on its own port, if it runs from this worktree.
2. It merges as today: tried and tested in the build's worktree, then the daily branch is moved forward to exactly that commit, in the main folder.
3. It runs `worktree.mjs remove`.

If `:8123` still runs from that worktree, its files are gone after step 3. Vijay restarts it from the main folder; the agent does nothing about it.

**The other agent may go on building:** it is in its own worktree. **Only a change to the shared skills is different,** because it is live for every agent at once. Before that merge (`ship-build`, *Tool Repos*), the agent checks two things and asks Vijay if either is not so:
- the servers on both agents' ports are off;
- no worktree holds uncommitted changes, and no build branch waits to be shipped (parked ones that Vijay has named do not count).

A server that is off is a good sign, but no proof: an agent can write code without one.

### 2.5 Two system users
Antigravity often runs as `vijay_oci`, Claude as `vijay`. Checked on 2026-12-25: `vijay` can use git and write in a worktree of `vijay_oci`, because git was told to trust `/data/agent-home/*` and the group may write. The other direction works too, checked on 2026-12-26: trial, case 7.

### 2.6 Files
**Agents repo:**
- `tools/worktree.mjs`, `tools/worktree.test.mjs`: new. `tools/bug-run.mjs`: uses it.
- `skills/ideate/SKILL.md`: Modes 2 and 4, and the final spec merge.
- `skills/build/SKILL.md`: Step 0.5, *Tools* 1, batch mode step 5, handoff (§2.3).
- `skills/verify-build/SKILL.md`: target resolution finds the worktree instead of switching branches.
- `skills/check-feature/SKILL.md`: pre-flight works in the build's worktree.
- `skills/ship-build/SKILL.md`: Mode A steps 4 and 5, *Tool Repos* step 1, *Abandoned*.
- `AGENTS.md`: Guardrail 8 and §6.

**DeepForagers:** this spec, and `AGENTS.md`, *Local Servers*: §2.3 in one line. The commit `21bfc3c` also set the `2a` row of the two sibling specs, `bug-run-one-check` and `night-feature-check`, to *In progress*, because all three were begun together.

**Out of scope:** the new bug flow, and the day and night branches. Both come next, each with its own spec.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-worktree-for-every-command`, into its `main` on a separate OK that names the repo, and only between two builds (§2.4). DeepForagers, same branch name, into the daily branch.
- [x] **Who runs it:** Claude and Antigravity, as `vijay` or `vijay_oci`, through the skills.
- [x] **What it can change:** makes and removes worktrees and their branches; up to two lines in `.git/info/exclude` (`node_modules` and `.env`). It never removes anything that is not committed and merged.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` its commits in the agents repo. Worktrees that are open then can still be finished as they are.

## 4. Trial
On a throwaway clone of DeepForagers in `$AGENT_HOME/scratch/<agent>/<YYYYMMDD>-worktree-for-every-command/`.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | Follow `/ideate` for a small made-up fix, up to *"Spec approved"* | Main folder on the daily branch and clean at every step; the spec arrives there; worktree and branch are gone |
| 2 | Follow `/build`, `/verify-build` and `/ship-build` for it (one line of text) | As in case 1; build and tests pass in the worktree and after the merge |
| 3 | Two builds open at once; ship one, then the other | Both arrive; neither sees the other's files before that |
| 4 | `remove` with an uncommitted file; with an unmerged branch; with an unfinished merge | Refused each time, with the reason; nothing changed |
| 5 | `add` for a branch that has a worktree; for a branch without one | Prints the path and whether it is clean; checks the branch out |
| 6 | Start a server from the worktree on the agent's port, then ship | The page shows the change before the merge; that server is off afterwards; a server on another port still runs |
| 7 | In a worktree made by the other system user: commit, then `remove` | Works for `vijay` and for `vijay_oci` (Vijay runs the second one) |
| 8 | Before a merge into the agents repo, with a server on the other agent's port; then without one, but with an unshipped build branch | Asks Vijay both times |
| 9 | `bug-run`'s own tests, and `bug-run --prepare` in the clone | Unchanged |

### Trial record (builder, 2026-12-25, `agents@8a12ee1`)
`bash trial.sh <agents folder>` in `$AGENT_HOME/scratch/claude/20261225-worktree-for-every-command/`, output in `out.txt`.

| # | Actual |
| :-- | :--- |
| 1, 2, 3 | Matched, by following the commands of the skill texts: main folder on the daily branch and clean at every step; both builds arrive; 778 tests pass in each worktree; folders and branches gone |
| 4 | Matched: unmerged, uncommitted file, unfinished merge, each with *Nothing was removed* |
| 5 | Matched |
| 6 | Matched in part: a server on `8124` ran from the worktree and was off afterwards, one on another port still ran. The change in the trial was not one a page shows |
| 7 | Matched on 2026-12-26 with `agents@9e22d11`, in a small throwaway repo with the same group rights: each user committed to, merged and removed a worktree of the other. Vijay ran the `vijay_oci` side. `$AGENT_HOME/scratch/claude/20261226-answers/two-users/` (`two-users.sh`, `result.txt`) |
| 8 | Matched, on the real repo: port 8129 listens and `text-labels` waits to be shipped, so the agent would have to ask. The question itself is only read through |
| 9 | Matched: the 71 `bug-run` tests are unchanged and pass |

## 5. Decision Log
- 2026-12-25 · own worktree and own branch for every command, from the daily branch · *"also a separate work tree right"*, *"yes. that is perfect"* · rejected: switching the main folder, because two builds get in each other's way
- 2026-12-25 · try-out on `:8123`, started by Vijay from the build's worktree; or he asks an agent for a server · *"8123, vijay will manage it manually"*, *"i can always nudge the agents to start a server if i want to see their changes"* · rejected: a reminder about `:8123` at the merge
- 2026-12-25 · agents stop their own server at the merge · *"at the time of merger, they can stop the server"*, *"it is a good cleanup anyways"*
- 2026-12-25 · build order · *"i think you can build them all"*: Claude builds the three process specs, not Antigravity
- 2026-12-25 · build: `worktree.mjs` also has `list` (read-only), so that the check before a skills merge does not depend on an agent looking everywhere by hand; `/ship-build` merges a moved daily branch into the build branch instead of testing on a detached copy, so that `remove` finds the worktree
- 2026-12-25 · a stopped server alone does not count as idle; check for half-done builds too · Claude's suggestion, *"fine"*

## Also fixed

| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| Trial S1: `remove` took the worktree away, then git kept the branch, when the pushed one lacked commits | New | `agents@fb9bf80` | Test *leftovers*; reviewer's steps again |
| Trial N1, in part: `list` names commits that are on no branch | New | `agents@fb9bf80`, `agents@86d9777` | Test; reviewer. The rest is N5 on the findings list |
| Trial N2: a leftover folder in the way still made a branch | New | `agents@fb9bf80` | Test; reviewer |
| Trial N3: a worktree whose folder is gone counted as open | New | `agents@fb9bf80` | Test; reviewer |
| `/check-feature` S1: parking an exploration asked for the full tests | New | `agents@9e22d11` | Read again |
| `/check-feature` S2: `ship-build` did not send a new session into the build's worktree before step 4 | New | `agents@9e22d11` | Read again |
| `/check-feature` S3: no test for the `.env` link and the ignore lines | New | `agents@9e22d11` | New test; fails without the code |
| `/check-feature` N2: `--agent` missing in three places | New | `agents@9e22d11` | Read again |
| `/check-feature` N3: `list` left out branches with a name of the user's own | New | `agents@9e22d11` | Test; `list` on the real repo |

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-25 | 778/778; tools: `worktree` 18/18, `bug-run` 71/71 |
| Trial (replaces the browser check and `/check-ui`) | PASS | 2026-12-25 | Repeated by an independent reviewer: cases 1–6, 8 and 9 on `agents@30fc07b` (8 by reading the text and list); S1, N1–N3, cases 4 and 5 and both test files again on `agents@86d9777`. Case 7 run on 2026-12-26 by Vijay and the builder, both directions (trial record). Must-Fix: 0; fixed: S1, N2, N3, N1 in part; listed: N4, N5, N6 (`plans/fixes/findings/20261225-worktree-for-every-command/`) |
| Local checkpoint commit | Done | 2026-12-25 | `21bfc3c`, `agents@30fc07b` |
| `/check-code 20261225 plans/fixes/worktree-for-every-command` | PASS | 2026-12-25 | Both repos, by the builder; nothing to repair |
| `/check-ui` | `N/A — nothing shipped changed` | 2026-12-25 | |
| `/check-feature plans/fixes/worktree-for-every-command` | BLOCKED | 2026-12-25 | By Antigravity: reviewed `86023e7`, `agents@8ccdc0c`; Must-Fix: 0; fixed: S1–S3, N1–N3 (`agents@9e22d11`); report: `plans/code_reviews/20261225_worktree-for-every-command_feature_check/report.md`; blocked then: R11, T7, since run in both directions (trial record, case 7); signed off in the next row |
| `/check-feature plans/fixes/worktree-for-every-command N/A` | PASS | 2026-12-26 | Reviewed 86023e7, agents@8ccdc0c, signed off at 9191ce5, agents@9e22d11; report: plans/code_reviews/20261225_worktree-for-every-command_feature_check/report.md; listed: none |
