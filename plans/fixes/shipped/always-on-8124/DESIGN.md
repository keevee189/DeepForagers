# Fix Spec: `8124` and `8129` always show the finished features (`always-on-8124`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-26 | *"all three specs approved by the way. i saw them."* |
| 2a — Build & Polish | Done | 2026-12-26 | *"you can implement them all one after the other. I approve all of them for implementation too"*; at 22:32, asked "Start building always-on-8124 tonight?": *"Yes, tonight"* |
| 2b — Checkpoint & Review | PASS | 2026-12-26 | Commits: `673547f`, `agents@0a8b46c`; fixes up to `agents@3099c29`. Built by Opus 5.6. Trial case 10 is open: it needs Vijay and a real merge |
| Archived | Done | 2026-12-26 | Vijay, asked *"Archive always-on-8124 and merge it into the agents repo's main, live for all agents?"*: *"Yes, make it live"*; agents `main` at `3099c29` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-26: *"everytime you push something out to the <daily>-feature. i can just to go 8124 and check it out"*, *"you can control that. everytime you merge something to branch, restart it"*, *"yes..you control 8124. do whatever serves you better"*, *"make it an agentic behavior so AG can do the same for 8129"*

## 1. Problem & Root Cause
To try out the finished features, Vijay has to start a server from the right folder himself. If that folder is removed after a merge, his server keeps running from a folder that no longer exists.
`8124` is Claude's port today and `8129` is Antigravity's, for every kind of work: builds, reviews, bug runs, `/wrap-daily`. Something else runs there each time, and each of them stops it at the end.

## 2. Proposed Fix & Files Touched

### 2.1 What runs where
| Port | What | Who starts and stops it |
| :--- | :--- | :--- |
| `8123` | Vijay's own | only Vijay |
| `8124` | the newest `<YYYYMMDD>-feature`, always | Claude, with the script below |
| `8129` | the same | Antigravity, with the same script |
| `8125` | opencode, as today | opencode |
| a free random port | every other run of Claude or Antigravity | the run that started it, by its process id |

**One rule for every agent:** each looks after its own port and never touches another's. Another agent joins with one more line in the table of ports.

**After a merge by the other agent,** your own port is behind until your agent works again. So the report of a merge always names the port that is up to date.

### 2.2 The script
`node $AGENT_HOME/agents/tools/live.mjs up --agent <claude|antigravity>`. Below, `8124` stands for the port of that agent.

1. It takes the tip of the newest `<YYYYMMDD>-feature`. That commit runs on `8124` already: nothing to do.
2. **It builds first, in a folder of its own** in `$AGENT_HOME/scratch/live/`, while the old version goes on running. So removing a build's worktree never harms it.
3. **Then it changes over:** stops the old version, starts the new one, checks that it answers, and removes the old folder. `8124` is away for a second or two.
4. **The build fails, or the new version does not answer:** the old version runs on or is started again, and the script says so. The merge itself stays as it is.
5. Something on `8124` that it did not start: it leaves that alone and says what it is.

`live.mjs status` says which commit runs, and whether it is the newest. `live.mjs down` stops it and removes its folder.

It never asks Vijay. A story that is open on `8124` during the change needs a reload.

### 2.3 When it runs
After everything that moves `<YYYYMMDD>-feature`, once the tests there have passed:
- **`/ship-build`:** a feature is merged into it, or an urgent fix is brought in from the day branch. The report ends with: *"To try it out: `http://localhost:8124`"* (Antigravity: `8129`) instead of a command to start.
- **`/wrap-daily` and `/prepare-daily`:** the new day's branch is made.
- **`/check-daily`:** the day branch is brought in.
- **`check-ui`:** at its beginning, in the background. This also starts it again after a restart of the computer.

### 2.4 Everything else leaves these two ports
- *"Your own port"* in the skills means a free random port from now on, by the one definition in `AGENTS.md`. Nobody stops a server by its port any more, only by its process id.
- **Before a tool goes live,** `/ship-build` looks whether an agent's server is running, as a sign that somebody is at work. From now on it looks for servers that run from a build's worktree. The two always-on servers do not count.

### 2.5 Files
**agents repo**
- `tools/live.mjs` with tests (new). It shares the code for making, starting and stopping with `tools/old-build.mjs` (from `lighter-check-ui`)
- `tools/worktree.mjs`: its link to the shared `node_modules` and `.env` can be used by `live.mjs`. `tools/check-features.mjs`: a comment. `tools/project-summary.mjs`: the always-on servers are not listed as worktrees
- `skills/build/SKILL.md`: where the user can try out a build
- `skills/ship-build/SKILL.md`: 2.3, and *Tool Repos*, step 1
- `skills/wrap-daily/SKILL.md`, `skills/prepare-daily/SKILL.md`, `skills/check-daily/SKILL.md`, `skills/check-ui/SKILL.md`: one line each
- `skills/check-app-health/SKILL.md`, `skills/run-micro-batch/SKILL.md`, `skills/bug-run/` (agents and references): where they name a fixed port or stop a server by its port

**DeepForagers**
- `AGENTS.md`, *Local Servers*: 2.1, and who may stop what
- `rules/skills/check-daily.md`: the port of each agent, `claude 8124`, `antigravity 8129`, and the two commands `live_build` and `live_serve`. A project without these lines has no such servers. The scripts read the ports only here (`old-build.mjs` read them in `AGENTS.md` before)
- `README.md`: the ports. `.claude/launch.json`: another port than these two

**Depends on** `lighter-check-ui` being live: random ports for `check-ui`, and comparing with the always-on server of the same agent.
**Out of scope:** Vijay's `8123`; opencode; the server at night, which is the same one.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-always-on-8124`, into its `main` on a separate OK that names the repo; DeepForagers, the same name, into the day branch.
- [x] **Who runs it:** Claude and Antigravity, through the skills above. A server that was started by the other system user cannot be stopped: the script says so, and the next run by the right user does it.
- [x] **What it can change:** its own folders in `$AGENT_HOME/scratch/live/`, and only the server of its own agent, and only one that it started itself. Never a branch, never `8123`.
- [x] **Trial:** §4, cases 1 to 9. Case 10 is still open: Vijay opens `8124` after a real merge.
- [x] **Undo:** stop the server with `live.mjs down`, then `git revert` the commits in the agents repo and in DeepForagers.

## 4. Trial
On another free port and with a throwaway collecting branch, except for cases 8 and 10.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | A commit is merged into the collecting branch, then `up` | the new version answers; away for at most 3 s |
| 2 | `up` again | *nothing to do* |
| 3 | A commit that does not build | the old version still answers, and the script says why |
| 4 | A foreign server on the port | left alone, named in the message |
| 5 | The worktree of the collecting branch is removed | the server still shows every page |
| 6 | The process is gone, as after a restart of the computer | `up` starts it again |
| 7 | A new day's collecting branch | `up` moves to it |
| 8 | On `8124`: the session that started it is closed | it still answers |
| 9 | `up --agent antigravity` while Claude's server runs | only Antigravity's starts; Claude's goes on without a break |
| 10 | On `8124`: Vijay opens it after a real merge | he sees the feature |

### 4.1 Results of the builder
`agents@0a8b46c`, cases 1 to 7 and 9 again at `agents@3099c29` with the same results (longest gap 0.24 s, with all tests running beside it). They run with one script in a throwaway clone, two free random ports, another program asking the port every 20 ms.

| # | Actual | |
| :-- | :--- | :--- |
| 1 | The new version answers; longest gap 0.15 s | matched |
| 2 | *nothing to do*, in 0.2 s | matched |
| 3 | 226 answers, none failed; the old version still shows; the script prints the two compiler errors | matched |
| 4 | `python3 -m http.server` named with its process, port and folder; it still answers after `up` and `down` | matched |
| 5 | All 642 files of the app are served after the worktree was removed | matched |
| 6 | Process killed with `kill -9`: `up` starts it again, without a build | matched |
| 7 | Moves from `20261226-feature` to `20261227-feature` | matched |
| 8 | On `8124`, the real `20261226-feature`: started from a terminal tab, the tab closed, it still answers, and shows the Atlas and a story without errors. Then taken down with `live.mjs down`, because the new rules are not live yet. Closing a whole Claude session was not tried: `claude -p` is not signed in on this computer | matched, for a terminal |
| 9 | Only Antigravity's starts and stops; Claude's: 304 answers, none failed | matched |
| 10 | Needs Vijay and a real merge | **open** |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| M1: an old server that hangs was lost if the new version did not build, and blocked the port | New | `agents@3d94dd7` | Test, fails without the fix; reviewer paused a real server |
| S1, N7: a damaged state file blocked every command | New | `agents@3d94dd7`, `agents@3099c29` | Test, fails without the fix |
| S2: a server whose folder was deleted was not recognised, also in `old-build.mjs` | Old in `old-build.mjs` | `agents@3d94dd7`, test in `agents@16f281c` | Test, fails without the fix |
| S3: a clean-up that was cut short left its folder for good | New | `agents@3099c29` (second try) | Test, fails without the fix; reviewer killed `up` 6 times in the changeover |
| N2, N3, N5, N6, N8: another agent's name, the morning's worktree list, the user's own server in the busy check, two messages | New | `agents@3d94dd7`, `agents@3099c29` | Read by the reviewer; N6 and N8 also seen |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test`; the tests of the agents repo | PASS | 2026-12-26 | Full run: 802 of 802 at `673547f`; agents repo 482 of 482 at `agents@3099c29` |
| Trial (§4) | PASS, cases 1 to 9; **case 10 is open** | 2026-12-26 | Repeated by the reviewer: cases 1 to 7 and 9 at `agents@3099c29`, case 8 at `agents@16f281c` with a shell, not a whole session; DeepForagers `673547f`. Builder: matched, table in *4.1* |
| Local checkpoint commit (`fix(always-on-8124): implemented`) | Done | 2026-12-26 | `673547f`, `agents@0a8b46c` |
| `/check-code 20261226 plans/fixes/always-on-8124` | PASS | 2026-12-26 | By a new sub-agent (Opus 5.6). Reviewed 673547f, agents@0a8b46c; fixes verified at agents@16f281c and agents@3099c29; standards read: 0 of 7, none touched; Must-Fix: 0 open; fixed: M1, S1, S2, S3, N2, N3, N5, N6, N7, N8; dropped: N1 ("your own port" is defined once, in `AGENTS.md`), N4 (random ports begin at 32768, so 8126 cannot collide); listed: none |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-26 | |

## 6. Decision Log
- 2026-12-26 · Ideation · `8124` always runs `<YYYYMMDD>-feature`; every other run gets a random port · Vijay: *"we will keep an active version even on 8124 running there."*
- 2026-12-26 · Ideation · Restarted after every merge into that branch, without asking him · Vijay: *"you can control that. everytime you merge something to branch, restart it"*
- 2026-12-26 · Ideation · One rule for every agent: Claude looks after `8124`, Antigravity after `8129`, with the same script · rejected: one server for both, which two agents would restart · Vijay: *"make it an agentic behavior so AG can do the same for 8129"*
- 2026-12-26 · Sign-off · Spec approved, with the two others of the day (`sound-smoothness-report`, `lighter-check-code`, `always-on-8124`) · Vijay: *"all three specs approved by the way. i saw them."*
- 2026-12-26 · Build · Started · Vijay: *"you can implement them all one after the other. I approve all of them for implementation too"* and *"Yes, tonight"*
- 2026-12-26 · Build · Addition: building and starting are two commands, `live_build` and `live_serve` in `rules/skills/check-daily.md`, because `npm start` builds again while `8124` is away · decided by Claude
- 2026-12-26 · Build · Addition: two `up` of the same agent at the same time wait for each other, so that the newest version always wins · decided by Claude
- 2026-12-26 · Review · The trial's case 8 was done with a closed terminal tab and an ended shell, not a closed Claude session, and the server on `8124` was stopped again, because the new rules are not live yet · decided by Claude
