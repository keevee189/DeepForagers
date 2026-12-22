# Fix Spec: Bring `/scaffold-project` up to date (`scaffold-lifecycle-sync`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(scaffold-lifecycle-sync): approved`, then stops. No skill, template or test changes until *"Start implementation"*.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-22 | Vijay: *"Spec approved"*. Draft asked for with *"can you please draft the spec in a worktree"* |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(scaffold-lifecycle-sync): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-22: *"can you see if the scaffold-project skill has not lagged behind"*. Checked at `agents@29f5be1`, then again at `agents@48295c4` after that day's tool changes.
- **Decided at sign-off:** each agent keeps the same port in every project (§2.2).

## Decision Log
All proposed by Claude, and settled by Vijay's *"Spec approved"* on 2026-12-22.

| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-22 | Each agent keeps the same port in every project | Separate agent ports for each project | The shared skills and opencode settings already name these ports (§2.2) |
| 2026-12-22 | Each new project gets its own copy of the checks | One shared checker that every project calls | Global rule §5: a repo's tests must not need files from the skills repo |
| 2026-12-22 | The scaffold points to the global skill list | Repeating the list | The copy is what went out of date |
| 2026-12-22 | A file-size limit from the first day (new since the audit) | Adding one when files get big | DeepForagers needed three specs and 55 commits to split files of up to 13,281 lines |
| 2026-12-22 | No micro cards, weekly check or browser smoke test yet | Creating them empty | They only pay off once a project has features |

## 1. Problem & Root Cause
A new project passes its typecheck, build and 8 tests. The gaps appear when the other skills and tools run on it (measured on a fresh scaffold, 2026-12-22):

| Area | What a new project gets | What goes wrong |
| :--- | :--- | :--- |
| Branches | Plain `git init`, which names the branch `master` on this machine, and no day branch | `/ideate` cuts spec branches from the day branch and `/ship-build` moves `main`. Neither exists |
| Ports | One port, shared by the user and every agent | `/check-fixes` uses "your own port from `AGENTS.md`", and there is none |
| Servers | One `.server.pid` for every server | A second server overwrites the first one's entry. Once the second stops, the file is gone and `npm stop` can't find the first |
| Busy port | No check | `npm run start:bg` says "started" and exits 0, although the server never ran |
| `.gitignore` | Nothing for agent worktrees, `.claude/settings.local.json`, `.reports/`, logs or a linked `node_modules` | `/check-code`, `/check-ui` and `/ship-build` stop because the tree isn't clean. `/project-summary --save` refuses to run |
| Episode template | One "Stage 2" row and no Parts A–D | `/project-summary` calls a built episode "ready to build". The `/ideate` guide names Parts that aren't there |
| Fix template | No Decision Log (DeepForagers' template has none either) | `/ideate` and `/build` write to one. 13 of DeepForagers' 24 full fix and feature specs added since 2026-12-17 don't have it |
| Checks | None for six rules that DeepForagers enforces | Breaking each rule on purpose left all 8 tests passing |
| `test:one` script | Missing | `/build-batch` needs it |
| Skill text | Names 6 of the 14 global skills, and says to fix a failing template in the shared skill itself | Newer skills are never mentioned. Editing the live folder has been against the rules since `tools-build-track` |

**Why it fell behind:** nothing connects the scaffold to the tools that depend on it. `SKILL.md` says fixes to the generic template "go here first", but nothing checks that. On 2026-12-22, `tools-build-track` and `bug-pictures-and-cards` did update the scaffold, while `project-summary-skill` added `.reports/` to DeepForagers' `.gitignore` only.

## 2. Proposed Fix & Files Touched
No project has been created with this skill yet, so there is nothing to migrate.

### 2.1 Creating the project
- **Ask once, before anything is written:** show the folder, the port and the git steps. If the user says no to git, leave those steps out.
- **Git steps, after the checks pass:** `git init -b main`, commit `chore: scaffold <slug>`, then cut today's day branch (`git switch -c <YYYYMMDD>`). Still no push and no remote without an OK.
- **If a check fails:** fix the new project, tell the user, and suggest a `Process / Tooling` fix for the template. Never edit the shared skill's live folder.

### 2.2 Ports and servers
**Decided at sign-off:**
- **Each agent keeps the same port in every project** (Claude `8124`, Antigravity `8129`, opencode `8125`), and each project has its own port for the user. No other skill has to change. The catch: one agent can't serve two projects at the same time.
- **Rejected: separate agent ports for each project.** One agent could then serve two projects at once, but `run-batch`, `check-weekly`, two opencode config files and five opencode commands would have to change too.

What changes:
1. `templates/AGENTS.md` gets this section in place of its port line:

   ```markdown
   ## Local Servers
   Each agent has its own port, the same one in every project:
   - Claude: `8124` · Antigravity: `8129` · opencode: `8125`
   - The user: `{{PORT}}`. Agents **never** start, stop or test against it. `tests/review-rows.test.ts` fails a filled review row that names it, unless the row says `per the user`.

   Agents set `PORT` on every start and stop, for example `PORT=8124 npm run start:bg` and `PORT=8124 npm stop`. Without it, the command acts on the user's server. If your port is in use, another project may be running there, so check before stopping anything.
   ```
2. **One PID file and one log per port** (`.server-<port>.pid`, `.server-<port>.log`). `npm stop` reads `PORT` too, and stops only this project's server on that port.
3. **Busy port:** `npm start` and `npm run start:bg` print `Port <port> is in use` and exit 1. Otherwise an agent could end up testing another project's app.
4. **The user's port:** `scaffold.mjs` refuses `8124`, `8125` and `8129`. `SKILL.md` asks for a port that no other project uses (DeepForagers has `8123`).
5. **`.claude/launch.json`** starts the Claude app's preview on `8124`. Without it, Claude writes that file at its first preview, and the tree is no longer clean.

### 2.3 `.gitignore`
The new list, already tried on a scratch copy:

```text
node_modules
dist/
dist-server/
dist-test/
.server-*.pid
*.log
.env
.env.local
.env.*.local
.claude/worktrees/
.claude/settings.local.json
.gemini/worktrees/
.reports/
.DS_Store
.idea/
*.swp
```

`node_modules` has no slash because agents link it into their worktrees, and `node_modules/` doesn't match a link.

### 2.4 Templates
- **Episodes:** add the headings Part A, B, C and D before the template's own sections 1, 7, 8 and 11. Replace the "Stage 2" row with `Stage 2a — Build & Live Polish` and `Stage 2b — Checkpoint & Review Gate`.
- **Fixes and features:** add a `## Decision Log` before §1, with the columns this spec uses. DeepForagers' `plans/fixes/FIX_TEMPLATE.md` gets the same section. Existing specs stay as they are.

### 2.5 Checks in the new project's own tests
Ported from DeepForagers, and passing on a project that has no specs yet:

| File | What it checks |
| :--- | :--- |
| `tests/standards-sync.test.ts` (extended) | `AGENTS.md` is at most 12,000 bytes and links every `rules/skills/*.md`, with no dead links. `CLAUDE.md` imports it. The fix template keeps Tracks A–C, the Decision Log, and the Trial and review rows. The episode template keeps Parts A–D and the 2a and 2b rows. Bug pictures are at most 50 KB, named after their card and shown in it |
| `tests/review-rows.test.ts` (new) | No filled review row in an active spec names the user's port |
| `tests/file-size-budget.test.ts` (new) | No file in `ts/` or `tests/`, nor `styles.css`, is longer than 1,600 lines (DeepForagers' limit) |
| `tests/helpers/repo.ts` (new) | Helper for the tests above. Micro-card tests use it too |

`package.json` gets `"test:one": "npm run build:tests && node --test"`. DeepForagers' own `tests/standards-sync.test.ts` gets one line, for the Decision Log.

### 2.6 Skill text
- `SKILL.md` and `templates/AGENTS.md` point to the skill list in the global `AGENTS.md`. The pipeline line stays, because it says which template to use.
- `SKILL.md` says an archived folder needs a `PASS` from `/check-code` or `/check-fixes`, which the test already accepts. This was left over from `lifecycle-polish`.
- `templates/README.md` shows that a server started with `PORT` is stopped with the same `PORT`.
- `templates/AGENTS.md` gets one line:

  ```markdown
  - **Not set up yet:** micro cards, the weekly check and a browser smoke test. Add each when the project has enough features to need it. `$AGENT_HOME/DeepForagers` has working examples: `plans/fixes/micro/README.md`, `plans/weekly_checks/CONFIG.md` and `tests/ui/smoke.ui.ts`.
  ```

### 2.7 Keeping it up to date
- **A test in the agents repo**, `skills/scaffold-project/scaffold.test.mjs` (Node only, no packages). It creates a project in a temp folder and runs the other shared tools on it (trial rows 3, 4 and 6–9). If a tool starts to need something that a new project lacks, the test fails in the repo where the tool changed. It starts and stops only its own servers, on free ports.
- **One sentence in the Track C checklist** (`fix-feature-spec.md`, *Where it lives*), for changes a test can't see: "If new projects need it too, list the `scaffold-project` template."

### 2.8 Files
| Repo and folder | File | Change |
| :--- | :--- | :--- |
| agents, `skills/scaffold-project/` | `SKILL.md`, `scaffold.mjs` | §2.1, §2.2, §2.6 |
| | `scaffold.test.mjs` | New, §2.7 |
| agents, `skills/scaffold-project/templates/` | `AGENTS.md`, `README.md`, `package.json`, `dot-gitignore`, `ts/server.ts`, `ts/stop.ts` | §2.2, §2.3, §2.5, §2.6 |
| | `dot-claude/launch.json` | New, §2.2 |
| | `plans/episodes/DESIGN_TEMPLATE.md`, `plans/fixes/FIX_TEMPLATE.md` | §2.4 |
| | `tests/standards-sync.test.ts` | §2.5 |
| | `tests/review-rows.test.ts`, `tests/file-size-budget.test.ts`, `tests/helpers/repo.ts` | New, §2.5 |
| agents, `skills/ideate/references/` | `fix-feature-spec.md` | One sentence, §2.7 |
| DeepForagers | `plans/fixes/FIX_TEMPLATE.md`, `tests/standards-sync.test.ts` | Decision Log, §2.4, §2.5 |

`bug-sweep`, being built at the same time, touches none of these files.

### 2.9 Out of scope
- **The local agent outside DeepForagers.** Five opencode commands name DeepForagers' folder, so a second project can't run micro batches until they are made general.
- **DeepForagers' own `npm run stop`.** It stops every project's server on the machine, so it would also stop a new project's.
- DeepForagers' ocean standards, and `API.md` until a project has a backend.

## 3. Track Checklists
Track A: `N/A — no app change`. Track B: `N/A — no app change`.

### Track C — Process / Tooling
*Settled 2026-12-22 by Vijay's "Spec approved". Ticked when built.*
- [ ] **Where it lives:** §2.8. DeepForagers is the home repo (day branch). agents merges into `main`, which makes the change live for every agent and project at once, and needs its own OK.
- [ ] **Who runs it:** Vijay starts `/scaffold-project` by hand, in Claude or Antigravity.
- [ ] **What it can change:** it creates one new folder and refuses one that isn't empty. After a yes, it makes the first commit and two branches there. It deletes and overwrites nothing, and never pushes.
- [ ] **Trial:** §4.
- [ ] **Undo:** `git revert` of the named commits in both repos. Projects already created keep their files.

## 4. Trial (expected results written before the build)
A fresh agent that hasn't seen this spec follows `SKILL.md` from the agents worktree copy, with these inputs and a yes to the git steps:

- slug `tide-pools`, title `Tide Pool Explorer`, summary `An interactive tour of rocky-shore life.`, port `8130`
- parent `$AGENT_HOME/scratch/<agent>/<YYYYMMDD>-scaffold-lifecycle-sync/trial/`

Rows 1, 2 and 5 are done by hand in that project. The rest are checked by `node --test skills/scaffold-project/scaffold.test.mjs`.

| # | Case | Today (`agents@48295c4`) | Expected |
| :--- | :--- | :--- | :--- |
| 1 | `npm install`, typecheck, build, test | Pass, 8 tests | Pass, with the new tests included |
| 2 | Branches after the first commit | `master` only | `main` and `<YYYYMMDD>` on the same commit, with the day branch checked out |
| 3 | Add `.claude/worktrees/x/f`, `.claude/settings.local.json`, `.gemini/worktrees/y/f`, `.reports/r`, `debug.log` and a linked `node_modules` | All show as untracked | `git status --porcelain` prints nothing |
| 4 | Run `project-summary.mjs --save` and `check-batch.mjs` | The first refuses, the second works | Both exit 0 |
| 5 | Break one rule at a time, run `npm test`, then undo it: (a) `rules/skills/build.md` not linked in `AGENTS.md`; (b) `CLAUDE.md` without its import; (c) a 20 KB `AGENTS.md`; (d) a fix template without Track C, Trial and review rows; (e) a filled review row on port `8130`; (f) a 195 KB bug picture; (g) a 1,601-line file in `ts/` | (a)–(f) all pass; (g) has no check | Each one fails, and the message names the file |
| 6 | Start one project on two ports, then stop the second server | The only `.server.pid` is gone while the first server still runs | Each has its own PID file. The first keeps running and keeps its file |
| 7 | Start in the background on a port that another project is using | Says "started", exits 0 | Says `Port <port> is in use`, exits 1 |
| 8 | Scaffold with `--port 8124` | Accepted | Refused, and no folder is created |
| 9 | `project-summary` reads an episode whose 2a row is filled in | "ready to build" | "in review" |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test skills/scaffold-project/scaffold.test.mjs` (agents) | | | |
| `npm run typecheck && npm run build && npm test` (DeepForagers) | | | |
| Trial (§4; replaces the browser check and `/check-ui`) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(scaffold-lifecycle-sync): implemented`) | | | Clean tree in both repos before review |
| `/check-code <base-branch> plans/fixes/scaffold-lifecycle-sync` | | | Both repos' commits; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui` | | | `N/A — nothing shipped changed` |
