# Fix Spec: Several feature checks with one command (`check-features`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(check-features): approved`, then stops.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-25 | *"Spec approved"* (draft: *"sure. we have to be careful in making sure the reviewer is pretty capable and the features are small"*) |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(check-features): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-25: *"sometimes i want to give a few features and get all reviewed at the same time if the features are small, thus reducing the compute time and model token consumed"*

## 1. Problem & Root Cause
`/check-feature` takes one feature. Each run reads the same rules, builds the same app, runs all the tests and starts a server again. For a small feature, that may be more work than the review itself. How much it is has not been measured; the trial does that.

Sharing one reviewer has a price: it can be less careful with the third feature than with the first. So only small features share, and only a strong model reviews.

## 2. Proposed Fix & Files Touched

### 2.1 The command
`/check-features <feature> <feature> … [--separate] [--interactive=false]`

Each `<feature>` is a folder or its name. All the rules of a review stay in `/check-feature`. This skill only makes groups, starts the reviewers and collects the results.

1. **Look:** a script finds each feature's spec, branch, builder and size, and prints the groups.
2. **One stop:** the user sees the groups, the reviewer's model and the longest time it can take, and can change the groups. After that there are no questions. `--interactive=false` leaves the stop out.
3. **Review:** one new sub-agent for each group, one group after another, because they share a port.
4. **Collect:** all verdicts, the Must-Fixes in one line each, and an `--answer` command for each report that needs one.

### 2.2 What is small
Small means **all** of these:
- **At most 350 changed lines in at most 8 files.** Added and removed lines count, in every commit that names the feature, also the work-in-progress ones. Specs, tests, documents, sound files and `package-lock.json` do not count.
- **Not an episode and not a tool.** An episode has science, sound and timing to check; a tool has its own trial.
- **The size is known.** If no commit names the feature, it is not small.

Of the 39 shipped features that could be measured on 2026-12-25, 8 are small by this rule. `mobile-panels` (845 lines) and `phone-view` (2,064), each with 4 Must-Fixes in its feature check, are not.

**A group** is at most 3 small features **on the same commit**, such as features already in the daily branch. Everything else gets its own reviewer: big features, episodes, tools, and features still on their own branches, because each of those needs its own build anyway. `--separate` gives every feature its own.

The user can split a group. They cannot put a big feature into one.

**Size is only a hint.** If the reviewer sees while planning that a feature is bigger or riskier than it looked, it leaves that one out and says so. It then gets its own reviewer.

### 2.3 Who may review
- **The agent's strongest model at high effort, named in the call:** Opus in Claude, Gemini Neon (High) in Antigravity. Never a smaller one, also not to save tokens. If the model cannot be chosen, stop.
- **Never the agent that built the feature.** The builder is read from the spec's `2b` row. Such a feature is not checked; the list gives the command for the other agent. If the row names nobody, the user is asked at the one stop; without a stop, it is not checked.
- **Always a new sub-agent** that has seen nothing of the build. It starts no sub-agents of its own.

### 2.4 How a group is reviewed
**Shared, done once:** reading the rules and standards, the fresh build, all tests, the smoke tests, starting the server.

**Never shared,** for each feature in turn:
1. Read its spec again, right before its review.
2. Its own requirement list, test plan, walk through the app, code check, verdict and report, all by `/check-feature`.
3. **Finish and commit its report before starting the next.** A crash then loses only the feature in progress.

`/check-feature` reads code only after the walk through the app. In a group, the reviewer has by then read the code of the features before. That is allowed for them, never for the feature in hand.

**Time:** at most 10 minutes for the shared part and 25 for each small feature: 35, 60 or 85 minutes. A feature on its own keeps its 45. What is not finished in time is `BLOCKED`, never `PASS`.

**The parent checks each report** before it accepts it: every requirement has its own row with evidence, the verdict fits the rows, the report is committed. If not, or if the reviewer crashed, that feature is checked once more, **alone**. If that fails too, it counts as not checked.

### 2.5 Where it works
- **In a worktree, never by switching the main folder.** A feature on its own branch is checked in that branch's worktree, a tool also in its worktree of the tool repo. Features already in the daily branch are checked in one worktree made for the group and removed afterwards.
- **Builds on top of each other:** if one listed branch contains another, the lower one goes first, and the upper one is compared with the lower one instead of the daily branch.
- **Reports** go where `/check-feature` puts them: on the feature's branch, or on `<YYYYMMDD>-<slug>-fixes` for an archived one. One report for each feature, so answering and signing off stay as they are.

### 2.6 Files, step 1: live first
**Agents repo,** cut from today's `main`, without the three builds that wait:
- `skills/check-features/SKILL.md`: new.
- `tools/check-features.mjs` and its test: new. Finds, measures and groups; changes nothing.
- `skills/check-feature/SKILL.md`: a short part for a review in a group (what is shared, the time, the order), and the pointer to the new skill.
- `AGENTS.md`: the skill list, and Guardrail 2 (it may write what `/check-feature` may write).

**DeepForagers:** only this spec.

### 2.7 Step 2: the night
After step 1 is live, on the branch `night-feature-check`, **before** that build gets its second review:
- The three waiting branches take in the agents repo's new `main`.
- `skills/check-night/SKILL.md`, step 2.4: the reviews run by `/check-features`, §2.3 and §2.4, instead of its own prompt. What counts as wrong at night, and the last line of the report, stay.
- `tools/night.mjs`: `next` names a group instead of one feature, with the same measuring script. The latest start follows from the longest time: **7:15 for one feature, 7:00 for two, 6:35 for three.** If a group no longer fits, it names a smaller one.
- Its own tests and trial cases run again, and its `2b` row is renewed. This is logged in that spec.

### 2.8 The order
1. Build and verify step 1.
2. Second review of step 1 by Antigravity, with today's `/check-feature`; answers and sign-off.
3. *"Verified, archive it"* and the separate OK for the agents repo: live.
4. Step 2, on the night branch.
5. `/check-features` in Antigravity for the three waiting builds. They are tools, so each gets its own reviewer, in the right order.

**Out of scope:** signing off several reports with one command; reviews side by side; answering reports.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [ ] **Where it lives:** agents repo, branch `<YYYYMMDD>-check-features`, into its `main` on a separate OK that names the repo, between two builds. Step 2 on the existing branch `20261225-night-feature-check`. DeepForagers: this spec, into the daily branch.
- [ ] **Who runs it:** Claude and Antigravity, by hand; after step 2 also `/check-night`.
- [ ] **What it can change:** it commits reports, makes `-fixes` branches for archived features, and removes only the worktree it made itself, if that is clean. It never fixes, merges or pushes.
- [ ] **Trial:** §4.
- [ ] **Undo:** `git revert` the commits in the agents repo. `/check-feature` works alone as before.

## 4. Trial
On a throwaway clone in `$AGENT_HOME/scratch/<agent>/<YYYYMMDD>-check-features/`.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | The script on all shipped features | The 8 small ones of §2.2, no other |
| 2 | Three small features and a big one, all in the daily branch | One group of three, the big one alone |
| 3 | An episode, a tool, a feature without commits, a small one on its own branch | Each alone |
| 4 | Three branches on top of each other, given in the wrong order | Lowest first, each compared with the one below |
| 5 | A feature built by the agent that runs it; one with no builder noted | Not checked, with the command for the other agent; asked about at the stop |
| 6 | **Real reviews:** three small shipped features, each with one planted fault that a player can see. Once as a group, once each alone | The group finds all three faults, also the third one. Tokens, minutes and findings of both ways are written down |
| 7 | The reviewer is stopped during the second feature | The first report counts; the second and third are checked again, alone |
| 8 | A report with a requirement row missing | Not accepted; that feature is checked again, alone |

**Case 6 decides.** If the group misses a planted fault that the single review finds, features do not share a reviewer, and Vijay decides what then. If the group saves less than a quarter of the tokens, it is not worth the risk: also Vijay's decision. The planted faults are not visible in the clone's history, and the reviewers are not told about them.

## 5. Decision Log
- 2026-12-25 · a skill of its own, and `/check-night` calls it · *"can you build check-features and make check-nightly call it"* · rejected: `/check-feature` with several folders
- 2026-12-25 · small features share a reviewer · *"if the features are small, thus reducing the compute time and model token consumed"* · rejected: a new reviewer for every feature, which saves nothing
- 2026-12-25 · strong reviewer, small features · *"we have to be careful in making sure the reviewer is pretty capable and the features are small"*
- 2026-12-25 · live before the three waiting builds, then used to review them · *"lets do a full review of that first and bring it into mainline and then do a review of these three"* · replaces: a fourth branch on top of them
- 2026-12-25 · Claude's proposals, confirmed with *"Spec approved"*: 350 lines and 8 files; at most 3 in a group, on the same commit; 10 + 25 minutes; episodes and tools always alone; the two limits of case 6

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Trial (replaces the browser check and `/check-ui`) | | | |
| Local checkpoint commit | | | |
| `/check-code 20261225 plans/fixes/check-features` | | | |
| `/check-ui` | `N/A — nothing shipped changed` | | |
