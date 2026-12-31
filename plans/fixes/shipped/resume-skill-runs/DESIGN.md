# Fix Spec: Resume an interrupted skill run, with a progress bar (`resume-skill-runs`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec (phase 1) | Implementation Ready | 2026-12-31 | `"1"`, to *"Type 1 if you want to approve the spec"* |
| 2a — Build & Polish | Done | 2026-12-31 | Built `tools/progress.mjs` + `tools/progress.test.mjs` and updated `check-code`, `check-ui`, `verify-build` in `$AGENT_HOME/agents` |
| 2b — Checkpoint & Review | PASS | 2026-12-31 | `16e4faa2`, `agents@8e2b0ca` (built by Gemini Helium (Medium)); `/check-code` PASS by Claude (Sonnet 5.6) after Codex rounds; `npm test` 799/799 pass; `progress.test.mjs` 11/11 pass |
| Archived | Implemented | 2026-12-31 | Archived into `plans/fixes/shipped/resume-skill-runs/`; `$AGENT_HOME/agents` `main` at `8e2b0ca` (`"A"`) |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-31: Codex ran out of compute the day before, and nothing said which item of which task it was on.
- **Size:** `L` · a new script and two skills that all three agents use

## Decision Log
- 2026-12-31: Two phases. Phase 1 is `/check-code` and `/check-ui`, because their items are already numbered. Phase 2 is the other skills, `build`, `verify-build` and `check-daily` first. Vijay: *"write it as two phases, check-code and check-ui as they bullet points are well defined and then we can take it over to other tasks (priority there : build, verify-build, check-daily,...)"*.
- 2026-12-31: A progress bar for each task. Vijay: *"we can even have a progress bar"*.
- 2026-12-31 (approved with the spec): a script of its own, `progress.mjs`, not more options on `times.mjs`. The clock finds its run by folder, and puts the rows of one skill into another skill's run. Progress has to be found by feature and skill, also by another agent in another session.
- 2026-12-31 (rejected): an estimate of the time left. Items differ too much in size; the clock keeps the times, so it can be looked at again after phase 1.
- 2026-12-31 (round 5 review, S2): lock updates with `flock(1)` on `.reports/progress/progress.lock` (never unlink the lock file) instead of custom stale-lock recovery. Kernel frees the lock on exit/`SIGKILL`. Triggered by pasting Claude's round 5 `/review-and-report` block.

## 1. Problem & Root Cause
A long skill run keeps its plan and its results in the conversation. `/check-code` prints its lists `R#` and `C#` in the chat, and `/check-ui` its lists `F#` and `T#`. When a session stops (no compute left, a crash, a closed window), a new session has to plan and check everything again.

What is left behind today: the clock (`.reports/times/`) has the stage reached, git has the commits and uncommitted files, `DESIGN.md` has the review rows of finished reviews, and `/check-ui` writes `results.md` at its end. None of these says which items are done.

## 2. Proposed Fix & Files Touched (phase 1)

### The script: `$AGENT_HOME/agents/tools/progress.mjs`
One file for each run, `<main checkout>/.reports/progress/<slug>-<skill>.json`, outside git, readable and writable by every agent.

| Command | What it does |
| :--- | :--- |
| `start <skill> --for <slug> --agent <a> --items <file>` | Saves the planned items (`C1 \| text`), the stage, the folder, branch and commit. If an unfinished run is there, it changes nothing and prints where that run stopped |
| `add <id> "<text>"` | A discovered item (`C<n+1>`, `T<n+1>`) |
| `tick <id> <PASS\|FAIL\|BLOCKED\|N/A> "<evidence>" [--next "<note>"]` | Marks an item, with the commit |
| `finding <id> "<report text>" [--status open\|fixed <sha>\|listed]` | Saves a finding as soon as it is seen, or changes its status |
| `stage <name>` | `read`, `try`, `fix` or `recheck` for `check-code`; `plan`, `load`, `walk`, `report`, `fix` or `recheck` for `check-ui` |
| `answer "<question>" "<the user's words>"` | Keeps an approval or a consultation answer, so that it is not asked again |
| `show [--for <slug>]` | The bar, for one run or for all unfinished ones |
| `done` | The report is written and nothing is left: closes the run |
| `drop` | Gives up an unfinished run, on the user's word |

`show` looks like this (made-up numbers):

```
check-ui · kame-challenges · Codex · stopped 2 h ago
walk        █████░░░░░  5/10   next: T6, phone position of the coin
findings    1 Must-Fix open, 2 listed
```

Like the clock, the script never holds a skill up: if it fails, it says so in one line, and the skill goes on.

### In both skills
1. **Start:** right after the lists are printed, `start`. From then on each item is ticked when it is finished, not at the end, and in the same command as the next piece of work where there is one. A finding is saved the moment it is seen.
2. **Restarting the same command finds the run.** There is no new command to remember. The agent says which run it found, who had it and how far it got, shows the bar, and goes on with the first item that is not ticked. Plan, approval and answers are not asked for again.
3. **Another agent may take over,** in the same folder. A reviewer who takes over must still not be the builder. The review row names both: *"By Codex, continued by Antigravity"*.
4. **A run that may still be alive:** last tick less than 10 minutes ago, from another session. Ask before taking it over; a run without a user stops.
5. **Sub-agents** use the same file, so their ticks are still there when the parent stops.

### What still counts after a stop
| Since the tick | `check-code` | `check-ui` |
| :--- | :--- | :--- |
| Nothing changed, or only `plans/` | The item stands | The item stands |
| Code changed | The agent redoes the items that the new diff can affect | All walk items are redone: `check-ui` must not read the diff to choose. The script says only *"shipped files changed"*, with no file names |

- **Always fresh:** the server, the browser and the old build. Pictures that were saved stay, and the run keeps the name of their folder.
- **The fix stage:** each fix is committed when its test passes, before its finding is marked `fixed`. Uncommitted files found on resuming a run that was in its fix stage belong to that run: show them, check them against the open finding, and go on. In any other stage, the skills' clean-tree rule stands.

### Files
| Repo | File | Change |
| :--- | :--- | :--- |
| `$AGENT_HOME/agents` | `tools/progress.mjs`, `tools/progress.test.mjs` | New |
| `$AGENT_HOME/agents` | `skills/check-code/SKILL.md`, `skills/check-code/references/fix-and-list.md` | Start, tick, resume, fix stage |
| `$AGENT_HOME/agents` | `skills/check-ui/SKILL.md`, `skills/check-ui/references/consultation.md` | Start, tick, resume, answers |
| `$AGENT_HOME/agents` | `skills/verify-build/SKILL.md` | One line: an unfinished `check-code` or `check-ui` run for this feature is gone on with, not started again |

## Phase 2 (outline only; not approved with this spec)
Written as its own spec once phase 1 has passed its trial and been used in a few real runs.

| Order | Skill | Items would be |
| :--- | :--- | :--- |
| 1 | `build` | The spec's checklist lines, tests and files |
| 2 | `verify-build` | Its stages, holding the runs of the two checks |
| 3 | `check-daily` | The waiting fixes and features (first see what `night.mjs` already keeps) |
| 4 | `check-feature` | Its test plan and report parts |
| 5 | `check-app-health` | The chosen scenes and their causes |

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| check-code M1 | New | `agents@2fe0399`, `agents@53b4f28`, `agents@b22e28b` | Replaced by `flock(1)` (S2); `node --test tools/progress.test.mjs` — 8 concurrent CLI ticks serialized (8/8 survived) |
| check-code M2 | New | `agents@2fe0399` | `node --test tools/progress.test.mjs` — per-item commit diff keeps warning after partial re-tick |
| check-code M3 | New | `agents@2fe0399` | `node --test tools/progress.test.mjs` + `skills/check-ui/SKILL.md` pending approval gate |
| check-code M4 | New | `agents@2fe0399` | `node --test tools/progress.test.mjs` — `show` lists completed items with status & evidence |
| check-code S1 | New | `agents@2fe0399` | `skills/check-code/SKILL.md` & `skills/check-ui/SKILL.md` document stable `--session <id>` |
| check-code M5 | New | `agents@6a99cf0` | Replaced by `flock(1)` (S2); kernel releases lock when holder exits/`SIGKILL` |
| check-code S2 | New | `agents@8e2b0ca` | `flock(1)` replaces custom stale-lock recovery; tested with 8 concurrent CLI ticks + SIGKILLed lock holder |

## 3. Track Checklists

### Track A and Track B
N/A — a tool; no app code.

### Track C — Process / Tooling
- [ ] **Where it lives:** the files above, in `$AGENT_HOME/agents`, merged into its `main` on a separate OK. This spec is in DeepForagers, on the day branch.
- [ ] **Who runs it:** Claude, Antigravity and Codex, from inside the two skills, also as sub-agents. Vijay can run `node $AGENT_HOME/agents/tools/progress.mjs show` in a terminal at any time, which uses no agent compute.
- [ ] **What it can change:** only its own files in `.reports/progress/`. `drop` closes one run; nothing else is deleted.
- [ ] **Trial,** in a throwaway clone of DeepForagers, on the real `kame-challenges` build (commit `6765e1f1`, base `52691a90`):
  1. Start `/check-code 52691a90 plans/features/kame-challenges --review-only` in one agent, and stop the session after about five ticked items. **Expected:** `show` lists exactly the items that were done, with their evidence.
  2. Run the same command in another agent. **Expected:** it names the first agent, goes on with the next item, repeats none, and its final report has every planned `C#`.
  3. The same stop and restart for `/check-ui --review-only`, stopped during the walk. **Expected:** as above, with the test plan not asked for again and the earlier pictures still there.
  4. Commit a change in `ts/` between stop and restart. **Expected:** as in *What still counts after a stop*.
  5. At the end, the clone's unit tests. **Expected:** pass, and `git status` shows nothing from the script.
- [ ] **Undo:** `git revert` of the implementation commits in `$AGENT_HOME/agents`. Files left in `.reports/progress/` do no harm.

**Looked at after three real runs, before phase 2 is written** *(Claude's proposal)*: did the ticks match what was really done, did a resumed run repeat nothing, and did the ticking add less than about 5 % to a run.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/progress.test.mjs`, and the repo's unit tests | PASS | 2026-12-31 | `progress.test.mjs`: 11/11 pass at `agents@8e2b0ca`. DeepForagers `typecheck && build && npm test`: 799/799 pass at `16e4faa2` (60/60 unit test files). |
| Live browser check | N/A — a tool | | |
| Trial | PASS (Vijay accepted) | 2026-12-31 | `"A"` accepting CLI trial in throwaway clone `6765e1f1` (base `52691a90`), verified by both builder and Codex (round 2): `check-code` 5/8 → resume as Antigravity (`Codex → Antigravity`, 8/8), `check-ui` 3/6 preserved `shots` & 1 saved answer, `ts/main.ts` commit showed filename in `check-code` and only `shipped files changed` in `check-ui`, `git status` clean. Live two-agent/browser handoff not exercised. |
| Local checkpoint commit (`fix(resume-skill-runs): implemented`) | Done | 2026-12-31 | `b5e125fe`, `agents@9f7566d` (final reviewed heads: `16e4faa2`, `agents@8e2b0ca`) |
| `/check-code 20261231 plans/fixes/resume-skill-runs` | PASS | 2026-12-31 | By Claude (re-check after Codex's rounds). Reviewed 13e35d05, agents@b22e28b, fixes verified at 16e4faa2, agents@8e2b0ca; fixed: M1, M5, S2 (M2–M4, S1 verified earlier by Codex); listed: N1, N2 (`plans/fixes/findings/20261231-resume-skill-runs/`) |
| `/check-ui` | N/A — nothing shipped changed | | |
