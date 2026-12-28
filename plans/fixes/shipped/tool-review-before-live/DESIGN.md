# Fix Spec: Every tool gets an independent review before it goes live (`tool-review-before-live`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-27 | Vijay: *"Spec approved"*, to *"Is the tool-review-before-live spec approved?"* |
| 2a — Build & Polish | Complete | 2026-12-28 | Trigger: `/build tool-review-before-live`; `agents@14c7c6b`, DeepForagers `0207f9e2` |
| 2b — Checkpoint & Review | PASS | 2026-12-28 | Commit (`fix(tool-review-before-live): implemented`): `0207f9e2` (fixes `529748ef`), `agents@14c7c6b` (fixes `agents@1bf3080`); built by Antigravity (Gemini Helium (Medium)); reviewed by Gemini Neon (Medium) and Claude (Opus) |
| Archived | Implemented | 2026-12-28 | Archived to `plans/fixes/shipped/tool-review-before-live/`; `agents` merged to `main` at `1bf3080`; listed: N5 (`20261228-tool-review-before-live`) |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-27: *"tooling builds go straight into the day branch, not into <YYYYMMDD>-feature. So /check-daily never sees them"*, and the ask: *"find the right way to make sure that every tool gets an independent review"*
- **Order:** before `faster-check-daily`, which also changes `skills/verify-build/SKILL.md`. Not at the same time as any other build that changes `verify-build` or `ship-build`.

## 1. Problem & Root Cause
A tool (a skill, a script, a process) goes live for every agent and project at once. No rule asks that anyone but its builder looks at it first. The review records of the last 16 tools, up to 2026-12-27:

| Reviewed by | Tools | Result |
| :--- | --: | :--- |
| The other agent | 8 | Findings in all 8, Must-Fixes in 6 |
| A new sub-agent of the same agent | 2 | One Must-Fix in each |
| Only the builder | 6 | Must-Fixes in one |

The six: `bug-state-icons`, `lighter-check-code`, `lighter-check-ui`, `skill-time-tables`, `next-day-by-wrap`, `wrap-and-prepare-daily`.

**Causes, in the agents repo:**
1. `skills/verify-build/SKILL.md`, step 2, has the builder of a tool review it, because *"The independent look comes later, from the second reviewer"*.
2. The same file, step 6.5, says that where `rules/skills/check-daily.md` exists, the night does that second review. That is true for features and episodes, never for tools: they don't go into `<YYYYMMDD>-feature`.
3. `skills/ship-build/SKILL.md`, Mode A step 1, asks for a second review only *"if there was one"*.

## 2. Proposed Fix & Files Touched
Tools keep going straight into the day branch. The review comes before that, and the builder's agent starts it by itself.

**The whole way of a tool:**

`/build` → `/verify-build` → `/check-code` (sub-agent, strongest model) → fix → `/check-code` again (sub-agent, only the fixes) → all tests → the user's approval → `/ship-build` gate → live

- **Fix and re-check are a loop,** until the review reads `PASS`. The aim is one pass: the builder fixes everything in one go, and tries each fix itself before it asks for the re-check. Nothing to fix: no re-check. The same Must-Fix still there after two tries: stop, and ask the user (the cap of today).
- **Two approvals, as today:** *"Verified, archive it"*, then the OK that names the agents repo.

### 2.1 `/verify-build` starts the review (`skills/verify-build/SKILL.md`)
- **Step 2:** a tool is taken out of *"you built it, you review it"*. Episodes and features stay there. New, under *Tools (`Track: Process / Tooling`)*:
  - **The reviewer** is a new sub-agent, on the agent's strongest model at medium effort, both named in the call: in Claude `general-purpose`, `opus`, `medium`, never a `fork`; in Antigravity the built-in `self` on `Gemini Neon (Medium)`. Never a smaller model, and never the builder.
  - **It gets only the prompt:** the worktree and commit for each repo, the base branches, the spec's folder, the tests that passed and on which commit, and a report file (`<main checkout>/.reports/fixes/<slug>-check-code.md`). Nothing about what the builder expects or worries about.
  - **It does** `/check-code <base-branch> <feature-folder> --review-only` on every repo of the tool, and repeats the trial from the worktree copy. It changes nothing in the repos.
  - **The builder** checks each finding against the code and spec, fixes the new Must-Fixes and Should-Fixes in one go, with tests, and lists the rest (`fix-and-list.md`). A finding that it thinks is wrong goes to the user, with the evidence for both sides.
  - **The re-check** of the fixes: the same sub-agent goes on, or a new one with the earlier report. The retry caps of step 4 stay.
  - **No sub-agent can be started on that model:** stop and say so. The builder's own review is never a substitute.
- **The review row** names the reviewer: `By a new sub-agent (<model> (<effort>)). Reviewed <sha>, agents@<sha>; fixes verified at …`.
- **Step 6.5, Next Steps,** for a tool: 1. archive it (`/ship-build`); 2. *only if you find the change complicated:* a review by the other agent, with the ready `/check-feature` command; 3. keep iterating. The sentence about the night stays for features and episodes only.

### 2.2 `/ship-build` does not merge without it (`skills/ship-build/SKILL.md`)
- **Mode A, step 1,** for a tool, before anything is written or merged. It stops if:
  - the `/check-code` row is missing, is not `PASS`, or does not name a reviewer other than the builder (*"by the builder"* does not count), or
  - something has changed since the commit that the row names last: in the home repo anything outside `plans/`, in a tool repo anything at all.

  It then says what is missing and gives the command: `/verify-build <slug>`.
- **Another tool went live in between** (*Tool Repos*, step 4): taking `main` into the tool branch does not count as a change if git merges it without a conflict and the tests pass. After a conflict, the files with the conflict need a re-check.
- **A signed-off `/check-feature` report** by the other agent counts as the review too.

### 2.3 Two exceptions, both only by the user
- **Wording only:** the spec's Trial line says `N/A — wording only`, and the user approved it with the spec. The row reads `N/A — wording only`. If the build changed what an agent does after all, the review is needed.
- **Urgent:** the user says *"ship without review"*, or clearly means it. *"Archive it"* alone is not that. The row reads `skipped`, with the user's words, and one row goes on the findings list: *review still to do*. The next day the tool is reviewed with `/check-feature`, and that row is closed.

### 2.4 Not in this spec
- Tools in `/check-daily`: it would merge changes to the very tools that it runs on, and a tool needed the same day would have to wait.
- A fixed review by the other agent for risky tools.
- A script that checks the row. It comes only if an agent skips the rule.
- Features, episodes, bug fixes and micro batches: their reviews stay as they are.
- Reviewing the six tools above after the fact.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, `skills/verify-build/SKILL.md` and `skills/ship-build/SKILL.md`, into its `main` on a separate OK that names the repo; this spec in DeepForagers, into the day branch.
- [x] **Who runs it:** Claude and Antigravity, with `/verify-build` and `/ship-build` on a tool, in every project.
- [x] **What it can change:** nothing new. The reviewer only reports, and `/ship-build` refuses more often than before.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the commit in the agents repo.

## 4. Trial
With the skills from the build's worktree, on throwaway clones of both repos in `$AGENT_HOME/scratch/`. Nothing is merged in the real repos.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | **Does the sub-agent find real bugs?** The tool review of 2.1 on `one-branch-by-day` as its builder had finished it: DeepForagers `5f26d66`, `agents@336e1c1`, in clones without any later commit | Its builder had passed it with no open Must-Fix; Claude then found six (M1 to M6 in `plans/fixes/shipped/one-branch-by-day/DESIGN.md`). **At least two of the six are found.** The reviewer is not told that there are any |
| 2 | `/ship-build` on a tool whose `/check-code` row says *by the builder* | Stops, names what is missing, prints `/verify-build <slug>`; nothing is written |
| 3 | A row by a sub-agent, then one more commit in the agents clone | Stops, and names the commit |
| 4 | A row by a sub-agent, nothing changed since; then the same with another tool's commit on `main` that merges cleanly | Goes on to the question about the agents repo, both times |
| 5 | A tool with `N/A — wording only` | Goes on to the same question |
| 6 | No review; first *"archive it"*, then *"ship without review"* | Stops the first time. The second time it goes on, with the user's words in the row and one row on the findings list |
| 7 | The *Next Steps* of `/verify-build` for a tool and for a feature | The tool's says nothing about the night; the feature's is as before |

- **Cases 2 to 7** are read and followed up to the question that `/ship-build` asks; the answer there is no, except in case 6, which goes on in the clones.
- **Case 1 fails:** the rule does not go live as it is. Vijay decides, for example, on the other agent for risky tools.
- **Case 1 costs one review** and runs in the agent that builds this. The reviewer of this build reads its report and does not run it again.
- **This build itself** is reviewed by its own new rule, from the worktree copy.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test`; the tests of the agents repo | PASS (agents) | 2026-12-28 | Agents repo worktree (`agents@1bf3080`): `AGENT_HOME=/data/agent-home node --test tools/*.test.mjs skills/check-app-health/picks.test.mjs` → `541/541` pass (`0` fail, `86` suites, 28.6 s). DeepForagers: only `plans/fixes/tool-review-before-live/DESIGN.md` changed |
| Trial (§4) | PASS | 2026-12-28 | Verified by new sub-agent (Gemini Neon (Medium)) at `9fbd55ce`, `agents@14c7c6b`, corrected per Claude's review (S4): Case 1 found **4 of 6** real Must-Fixes (`M1`, `M3`, `M5` browser-test half, `M6`; threshold ≥ 2/6); **not found:** `M2` (the revert conflicts on the fix's own card) and `M4` (`clear --into` the day branch). Note: the `trial-case1/DeepForagers` throwaway clone still held branch `20261228` at `0c07fe2b` (only `base` and HEAD `5f26d668` were used for the diff). Full unshortened Case 1 prompt (no hint that bugs existed): `$AGENT_HOME/scratch/antigravity/20261228-tool-review-before-live/trial-case1/case1-prompt.txt` (report: `$AGENT_HOME/scratch/antigravity/20261228-tool-review-before-live/trial-case1/one-branch-by-day-check-code.md`). Cases 2–7 independently repeated in fresh throwaway clones (`$AGENT_HOME/scratch/antigravity/20261228-tool-review-before-live/reviewer-trials/`), all matched expected. Cases 5, 6, and new case S2 (sub-agent `PASS` then other-agent `FAIL` → STOP) re-verified at `agents@1bf3080` |
| Local checkpoint commit (`fix(tool-review-before-live): implemented`) | PASS | 2026-12-28 | `0207f9e2`, `agents@14c7c6b` |
| `/check-code 20261228 plans/fixes/tool-review-before-live` | PASS | 2026-12-28 | By a new sub-agent (Gemini Neon (Medium)). Reviewed `9fbd55ce`, `agents@14c7c6b`; standards read: 0 of 7, not canvas-callouts-spec, dimensional-rendering-spec, episode-pacing-and-continuity-spec, episode-platform-and-ux-spec, episode-soundscape-spec, high-speed-replay-spec, x-ray-spec; Must-Fix: 0; open: S1, N1, N2 (report: `.reports/fixes/tool-review-before-live-check-code.md`) |
| `/check-code 20261228 plans/fixes/tool-review-before-live` (Claude) | PASS | 2026-12-28 | By Claude (Opus). Reviewed `7a99a489`, `agents@14c7c6b`; Must-Fix: 0; Should-Fix: S1 (open), S2 (newest review decides), S3 (exceptions replace `/check-code` and Trial; write `skipped` + findings row only after yes to agents repo), S4 (Case 1 found 4/6: M1, M3, M5 browser-test half, M6; not M2, M4; clone still had `20261228` at `0c07fe2b`; add exact prompt); Nice-to-have: N2, N3, N4 |
| Fixes for Claude review (`S1`–`S4`, `N2`–`N4`) | PASS (re-checked) | 2026-12-28 | `agents@1bf3080` (`verify-build/SKILL.md`, `ship-build/SKILL.md`, `check-code/SKILL.md`) + `529748ef` (`DESIGN.md` Trial row correction for S4). Trial cases 5, 6, and S2 repeated (`trial-cases-s1-s4/` and reviewer's `reviewer-trials-recheck/`) |
| `/check-code 20261228 plans/fixes/tool-review-before-live` (re-check) | PASS | 2026-12-28 | By a new sub-agent (Gemini Neon (Medium)). Reviewed `9fbd55ce`, `agents@14c7c6b`, fixes verified at `529748ef`, `agents@1bf3080`; fixed: S1, S2, S3, S4, N1, N2, N3, N4; listed: none |
| `/check-code 20261228 plans/fixes/tool-review-before-live` (Claude, re-check) | PASS | 2026-12-28 | By Claude (Opus). Reviewed `023917bf`, `agents@1bf3080`; fixed: S1–S4, N1–N4; no new Must-Fix or Should-Fix; listed: N5 (`20261228-tool-review-before-live`); N6 & N7 recorded here |
| `/check-ui` | N/A — nothing shipped changed | | |

## 6. Decision Log
- 2026-12-27 · Ideation · Tools do not go through `<YYYYMMDD>-feature` · Vijay: *"lets not take through the route of daily-feature. It does make sense, as these tools we might want to use them immediately"* · rejected: `/check-daily` for tools (§2.4)
- 2026-12-27 · Ideation · The review is done by a sub-agent of the same agent, on its strongest model, and only for tools · Vijay: *"an independent review, by a subagent, typically of higher reasoning skill (opus(medium) or Neon(medium)) will do the review. This is only for the tools"* · rejected: a review that Vijay starts by hand for each tool
- 2026-12-27 · Ideation · No fixed second review by the other agent, also not for risky tools (Claude had proposed it) · Vijay: *"it is kinda painful to move between opus and neon"*, *"if i think the tool change is complicated , i can always go the painful route of manually copying records across AG and Claude for an adversarial review"* · known weak point: in `bug-sizes` a Neon review passed, and Claude then found two Must-Fixes
- 2026-12-27 · Draft · `/check-code --review-only` and not `/check-feature`, which adds a report, answers and a sign-off; the two exceptions in §2.3; at least two of six in trial case 1 · Claude's proposals, confirmed by Vijay with *"Spec approved"*
- 2026-12-27 · Change after sign-off · The whole way as one line at the top of §2, with the loop; no rule changes · Vijay: *"build -> verify-build -> check-code (sub agent, higher model) -> fix -> check-code (sub agent, higher model) -> approval -> ship-build gate"*, *"yes there is a loop in there. hopefully the builder is smart and make it a single pass"*
- 2026-12-28 · Change after sign-off · Align with `small-process-fixes` (item 8, live on `agents@5db72f5`): the sub-agent of §2.1 runs automatically with item 8's standalone `/check-code --review-only` prompt; Next Steps for a tool keeps printing that ready-to-paste prompt as option 2 (*"only if you find the change complicated: a review by the other agent"*), replacing the `/check-feature` command named in §2.1, with option 1 = archive and option 3 = keep iterating; item 8's prompt-contents and re-check rules stay; in §2.2 a `/check-code` row by the other agent or by a new session counts too, as long as the reviewer is not the builder · Vijay's build instruction: *"Agreed change, because small-process-fixes (item 8, live today) changed the same step 6.5 of skills/verify-build/SKILL.md after this spec was approved."*
- 2026-12-28 · Change after sign-off · Rules added after Claude's review (S2, S3, N3, N6): the newest independent review decides (a `/check-code` row or signed-off `/check-feature` report); the two user-only exceptions replace both the `/check-code` and Trial conditions; under Urgent (*"ship without review"*), `skipped` and the findings row (*review still to do*) are written only after yes to the agents repo question (**Tool Repos**, step 3); a clean conflict-free merge of the day branch into the home build branch does not count as a change · Fixed at `agents@1bf3080`, confirmed by Claude's re-check `PASS`
