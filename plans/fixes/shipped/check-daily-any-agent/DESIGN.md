# Fix Spec: Either agent may run `/check-daily` (`check-daily-any-agent`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(check-daily-any-agent): approved`, then stops.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-27 | Vijay: *"Spec approved"*, to *"Is the check-daily-any-agent spec approved?"* |
| 2a — Build & Polish | Complete | 2026-12-27 | Built by Antigravity (Gemini Helium); `agents@c508e99`, `6db68af` |
| 2b — Checkpoint & Review | PASS | 2026-12-27 | built by Antigravity (Gemini Helium); `6db68af`, `agents@c508e99` |
| Archived | Implemented | 2026-12-27 | Merged into `agents` `main` (`1351f7d`) and `DeepForagers` `20261227`; open nice-to-have notes N1–N4 from Claude `/check-code` remain non-blocking. |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-27: *"everything in a daily-feature will not come from the same agent. some will be Claude and some will be AG. So we should permit both AG and Claude to run check-daily. but we can use common sense to determine who might be better to do that based on who contributed more to the daily-branch and choose the other one for the rewiew"*

## 1. Problem & Root Cause
`night.mjs` gives an agent only what it did not build: `fixesNext` for the fixes, `next` for the features. `clear` lets nothing into the day branch until everything on `<YYYYMMDD>-feature` is checked. So:
- **A mixed day needs two runs,** one in each agent, each with all tests. Seen on a copy of 2026-12-27: Claude may check three of the four waiting fixes, Antigravity only the fourth.
- **A day built by one agent can only be checked by the other,** also when that one's weekly quota is nearly used up.
- **Nobody noted who built it:** then neither agent may check it.

## 2. Proposed Fix & Files Touched

### 2.1 The rule
**Either agent may run `/check-daily`, and one run checks everything that waits,** whoever built it. The script suggests who is better placed. It never refuses because of the builder, and the skill never asks about it. Starting it in an agent is Vijay's decision. The same with `--night`.

**What keeps the check independent:** the reviewer is always a new sub-agent with only the prompt of the skill. In Claude never a `fork`, which would know the whole conversation. Its model and effort stay as `/check-features` says.

### 2.2 The suggestion: `night checker`
A new command, one line, read-only. Over all fixes and features that wait **unchecked**, it adds up the changed lines of code (added and removed) for each builder, and suggests the agent with fewer.

- **Which lines:** those of the commits that `builtBy` finds for each item, without what `NOT_CODE` in `check-features.mjs` leaves out (specs, tests, documents, sound, the lock file) and without binary files.
- **Whose:** the builders that `status` names. Built by both: the lines count for both. Built by nobody noted or by opencode: they count for neither.

| Case | The line |
| :--- | :--- |
| One has fewer | `Better checked in Claude: Antigravity built 775 of the 775 changed lines. Either agent may do it.` |
| Both the same, or no lines at all | `Either agent may check it.` |
| Nothing waits unchecked | `Nothing waits for a check.` |

**Where Vijay sees it:** before he starts the check, so at the end of `bug-run --merge` into `<YYYYMMDD>-feature`, and of a `/ship-build` into it. `/check-daily` also shows it once at its beginning, and goes on.

### 2.3 `fixes-next` and `next`
- **`fixes-next`** names every unchecked fix, and no longer has a part *Not yours to check*. **`next`** names the first unchecked feature in the order in which they were finished, whoever built it.
- **Built by the agent that asks,** alone or with another: ` · the same agent` stands after the builder's name.
- `--skip`, the time limit of `--night`, and *None …* when nothing is left stay as they are.

### 2.4 The reports say it
- The report of each check names, at its top, who built it and who checked it.
- `/check-daily`'s report has one line, only if it applies: `Checked by the agent that built it: <ids>`. After a few weeks these lines show whether such checks miss more.

### 2.5 After a check that found something
The builder answers and the checker signs off, as today. If both are the same agent, **two sessions** keep them apart: the one that built it answers (or a new one), and the one that ran the check signs off (or a new one). Never one session for both.

### 2.6 Files
| Repo | File | What |
| :--- | :--- | :--- |
| agents | `tools/night.mjs` | `checker`; `fixesNext` and `next` without the refusal; the header and the usage line |
| agents | `tools/night.test.mjs` | the cases of §4 with made-up repos; the tests that expect *None that you may check* or *Not yours* now expect the new rule |
| agents | `skills/check-daily/SKILL.md` | *You check what the other agent built* becomes 2.1; the suggestion at step 2.1; steps 3b and 4 without the handover to the other agent; 2.4; 2.5 |
| agents | `skills/bug-run/references/finish.md`, `skills/ship-build/SKILL.md` | after a merge into `<YYYYMMDD>-feature`: show the line of `night checker` |
| agents | `skills/verify-build/SKILL.md` (step 7.1), `skills/check-feature/SKILL.md` (the line on archived features) | *an agent other than the reviewer* becomes *a session other than the reviewer's* |
| DeepForagers | `rules/skills/check-daily.md` | *The usual evening:* in either agent, better in the one that `night checker` names |

`NOT_CODE` is exported from `check-features.mjs` for this (one word there), not copied.

**Order:** goes live before the next bug run, and before `faster-check-daily` is built, which changes the same skill. No file in common with `qualify-by-size`.

**Out of scope:** `/check-features` and `/check-feature` typed by hand, and `bug-run --merge` in a repo without a collecting branch: there the other agent checks, as today. Choosing another model for the reviewer.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-check-daily-any-agent`, into its `main` on a separate OK that names the repo. DeepForagers, same branch name, into the day branch.
- [x] **Who runs it:** Claude and Antigravity, by `/check-daily`, by hand or by the timer (off today).
- [x] **What it can change:** `night checker` only reads. **What is new:** an agent can now bring its own work into the day branch, after a new reviewer has checked it. All tests, `night clear`, and the rule that nothing goes in when something is wrong stay. So does Vijay's yes for a push.
- [x] **The price:** the same kind of model may miss the same mistake twice. Accepted, because a wrong fix is easy to take out, and for a big feature the suggestion names the other agent.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the commits in both repos.

## 4. Trial
Cases 1 to 6 on a throwaway clone of DeepForagers, with the script from the build's worktree (`--repo <clone>`). The clone has only the two branches named here, both made from old commits. Cases 1 to 4 were real on 2026-12-27, 5 and 6 on 2026-12-26.

| # | Branches in the clone | Command | Expected |
| :-- | :--- | :--- | :--- |
| 1 | `20261227` at `989e7bc`, `20261227-feature` at `aa84942` | `checker` | `Better checked in Claude: Antigravity built 775 of the 775 changed lines. Either agent may do it.` |
| 2 | the same | `fixes-next --agent antigravity` | All four fixes. *The same agent* at `atlas-card-moves-into-view`, `coin-stamps` and `complete-modal-landscape-fit`, not at `bug-state-icons` |
| 3 | the same | `fixes-next --agent claude` | The same four, *the same agent* only at `bug-state-icons` |
| 4 | the same, and a report `20261227_fixes_check` with `Night: all good` for all four | `checker`, `fixes-next` | *Nothing waits for a check.* and *None: every waiting fix has its check.* |
| 5 | `20261226` at `2e78663`, `20261226-feature` at `0c0987c` | `checker` | `Better checked in Antigravity: Claude built 826 of the 826 changed lines. Either agent may do it.` |
| 6 | the same | `next --agent claude` | `low-seabeds`, *the same agent*. With `--skip low-seabeds`: `atlas-view-shortcuts` |
| 7 | made-up repos, in `night.test.mjs` | `checker` | Both agents with different numbers of lines; the same number; one fix built by both; one by nobody noted; only tests changed |
| 8 | the first real evening, with Vijay | `/check-daily` in either agent | One run checks everything, asks nothing, and its report has the line of 2.4 if it applies |

Case 8 comes after it is live, and does not hold up `2b PASS`.

## Decision Log
| Date | Decision | Why |
| :--- | :--- | :--- |
| 2026-12-27 | Both agents may run it, for everything that waits | Vijay, *Source*. **Replaces** in `night-feature-check` and `one-branch-by-day`: only the agent that did not build it |
| 2026-12-27 | The other agent is a suggestion, never a refusal and never a question | `/check-daily` runs without questions; quotas can speak against it |
| 2026-12-27 | *Contributed more* means changed lines of code, not the number of fixes | One feature outweighs five small fixes |
| 2026-12-27 | The suggestion comes at the merge too | Shown only when the check starts, it would come too late |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| S1 — `skills/check-daily/SKILL.md` step 3b missing `You are the reviewer the user wants, whatever your model.` | new | `agents@64de1f8` | Confirmed absent in step 3b; added verbatim to match step 4. |
| S2 — `tools/night.test.mjs` `checker (trial case 7)` lacked decisive assertions for (a) dual-built counted for both, (b) binary NUL file exclusion, (c) unchecked-only filtering (fixes & features) | new | `agents@64de1f8` | Strengthened dual-built test and added 3 new tests; each failed on mutation of its rule ((a) `4 of 4` vs `10 of 10`; (b) `NaN`; (c1/c2) `10 of 14` vs `4 of 4`). Full `agents` suite: `519/519` passed. |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Tests of the agents repo, and `npm run typecheck && npm run build && npm test` | PASS | 2026-12-27 | DeepForagers: `844/844` passed (`0` fail). `agents`: `516/516` passed (`night.test.mjs` `40/40`; `check-features.test.mjs` `19/19` and `daily.test.mjs` `38/38` re-run outside sandbox passed `0` fail). |
| Trial (§4) | PASS | 2026-12-27 | Repeated independently by reviewer (`night.mjs` at `agents@c508e99`) on fresh throwaway `--shared` clones: cases 1–6 matched expected verbatim (clones removed); case 7 passed in `night.test.mjs` (6/6; file 40/40). Case 8 deferred to first real evening with Vijay. |
| Local checkpoint commit (`fix(check-daily-any-agent): implemented`) | PASS | 2026-12-27 | `DeepForagers@6db68af`, `agents@c508e99` (clean worktrees before review) |
| `/check-code 20261227 plans/fixes/check-daily-any-agent` | PASS | 2026-12-27 | Claude (Opus 5.6), `--review-only`. Reviewed d6f3db5, agents@c508e99; fixes verified at f1d4ef0, agents@64de1f8; standards read: 0 of 7, not all 7 (process/tooling only); Must-Fix: 0; fixed: S1, S2; open: N1, N2, N3, N4 |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-27 | Process/tooling only |
