# Fix Spec: Codex runs our process without being stopped by our own setup (`codex-setup`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-30 | `"1"`, to *"Type 1 if you want to approve the spec."* |
| 2a — Build & Polish | Complete | 2026-12-30 | `/build 15 codex-setup` |
| 2b — Checkpoint & Review | PASS | 2026-12-30 | Commit (`fix(codex-setup): implemented`): `8d12a4f9`, `agents@e19e8ef`; fixes: `d538b0c8`, `agents@17a5e52` (built by Gemini Helium (Medium)) |
| Archived | Implemented | 2026-12-30 | `"1"`, to *"Type 1 if you want to archive it and run ship-build."*; `"1"`, to *"Type 1 if you want to merge it into main of the agents repo. It goes live for every agent and project at once."* |

- **Track:** `Process / Tooling`
- **Source:** the first Codex build, `shots-overview-wraps`, 2026-12-30: five stops, none caused by the fix itself. Takes over the finding `X.261230201848`
- **Size:** `M` · six small changes in one tool repo, one of them in the shared worktree removal
- **Build order:** before `cleanup-merged-branches`, which removes more worktrees, and before Codex builds `kame-challenges`
- **Built by:** Claude or Antigravity, not Codex: the `agents` repo is outside the folder that its chat may write to

## Decision Log
- 2026-12-30 · Ideation · Codex worktrees move to `.codex-worktrees/` · this replaces the choice of `.codex/worktrees/` in [`codex-parity`](../shipped/codex-parity/DESIGN.md), which depended on the sandbox allowing it. By default it does not · rejected: one more writable folder in the Codex settings for every build
- 2026-12-30 · Ideation · The sandbox stays closed for `.git` and the network. Commits, servers and browser tests go on asking Vijay · rejected: opening both, because `.git` holds the history of every branch for all agents
- 2026-12-30 · Ideation · No new place for the build timer: it writes to `.reports/times`, where Codex may write. In the first build it only broke a sentence in a pasted prompt
- 2026-12-30 · Ideation · Vijay: `"1"`, to *"Type 1 if you want me to write the spec `codex-setup` with points 1 to 5 and 6b as above."*

## 1. Problem & Root Cause
Paths are in `$AGENT_HOME/agents` unless they say otherwise. "Tested" means with `codex sandbox` (0.180.0, `workspace-write`) in a throwaway repo, 2026-12-30.

1. **`show-ready` never ends in Codex.** `tools/show-ready.mjs:84` hands text to `git cat-file --batch` with the `input` option of `spawnSync`. In the sandbox the other program never learns that the text has ended, so it waits forever. Tested: even `cat` hangs this way. No other tool uses `input`.
2. **Codex cannot write in its worktrees.** `tools/worktree.mjs:19` puts them in `.codex/worktrees`, and the sandbox makes all of `.codex/` read-only. Tested: a worktree in `.codex-worktrees/` can be edited.
3. **The model-name test fails in the live folder, but not in a worktree.** `tools/models.test.mjs:39-74` reads every file on disk, also ignored ones: Codex's built-in skills in `skills/.system/`, and old reports in `tools/reports/`.
4. **Files that the Codex app makes look like unsaved work,** so `/ship-build` stops: `skills/.system/` here, `.codex-attachments/` in DeepForagers. Since 2026-12-30 both are ignored, but only in `.git/info/exclude` on this computer.
5. **Servers outlive their worktree.** `live.mjs show` starts a server that runs on. `remove` in `tools/worktree.mjs` deletes the folder without looking for one, and `hide` cannot find the server once the folder is gone. On 2026-12-30 a server of `20261230-episode-animal-names-fixes` was left on port 42449 and stopped the next ship.
6. **The record named the wrong model:** "GPT-6" instead of `gpt-6.2-sol` (low).

## 2. Proposed Fix & Files Touched

### `agents` repo
1. **`tools/show-ready.mjs`:** `runGit` writes `input` to a temporary file and gives git that file as its input. The file is always deleted, also after an error. The printed list stays the same.
2. **`tools/worktree.mjs`:** `FOLDERS.codex` is `.codex-worktrees`. The check that the folder can be written to stays, and so does its clear message.
   - `.gitignore`: `.codex-worktrees/` instead of `.codex/worktrees/`
   - The path in `skills/check-app-health/SKILL.md:32`, `skills/ship-build/SKILL.md:85` and `skills/check-features/SKILL.md:39`
   - `AGENTS.md`, section *Codex*, the worktree line becomes: *"Worktrees are in `.codex-worktrees/<branch>`. Commits, local servers, browser tests, and everything outside the chat's folder need the user's approval: ask for the exact command. Never widen permissions automatically."*
3. **`tools/models.test.mjs`:** checks only files that git tracks (`git ls-files -- skills tools`). The exceptions for tracked files stay. The test that uses a made-up folder keeps working.
4. **`.gitignore`:** `/skills/.system/`
5. **`tools/worktree.mjs` `remove`, `tools/live.mjs` `hide`:**
   - `remove` does all its checks first, as today. Then it looks for servers that run in the worktree.
   - Only the server that `live.mjs show` started there: it stops it, then removes the worktree, and says so in one line.
   - Any other server there, or one of another system user: **nothing is removed or stopped.** The message names the port, and the process if it can be seen.
   - The server does not stop: nothing is removed.
   - `hide --repo <path>` also works if the folder is gone. It finds the server by the saved path, and checks as today that the process is ours before it stops it.
   - `live.mjs` already imports `worktree.mjs`, so `remove` runs `live.mjs hide` as a command instead of importing it.
   - `daily.mjs tidy` uses the same `remove` and needs no change.
6. **`AGENTS.md`, section *Codex*,** one new line: *"In records and timers, name the exact model and reasoning effort of this session, such as `gpt-6.2-sol (low)`, never only the family."* The commit line stays as it is.

### DeepForagers
- `.gitignore`: `.codex-worktrees/` instead of `.codex/worktrees/`, and `/.codex-attachments/`

**Not part of this:** the Codex settings, the two lines in `.git/info/exclude` (they do no harm), leftover branches (`cleanup-merged-branches`), and `.agents/` or `~/.codex`.

### Tests (`agents` repo)
- `show-ready.test.mjs`: no call hands over `input` directly; the list is the same as before; no temporary file is left, also after an error
- `worktree.test.mjs`: the Codex folder; `remove` stops the preview server; with another server in the folder it removes nothing; a worktree without a server is removed as today
- `live.test.mjs`: `hide` after the folder is gone
- `models.test.mjs`: an ignored file with a model name passes; a tracked one still fails

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
N/A — tools only

### Track B — Visual, Simulation & Standards Retrofit
N/A — tools only

### Track C — Process / Tooling (replaces A and B)
- [x] **Where it lives:** the files above. `agents` merges into its `main` on a separate OK. DeepForagers (this spec and `.gitignore`) merges into the day branch.
- [x] **Who runs it:** all agents and both system users, through the commands they use now. No new command.
- [x] **What it can change:** `remove` can now stop one process: the preview server of the worktree it removes, of the same system user. `hide` can do the same for a folder that is gone. Nothing else is stopped or deleted that was not before. No Codex settings.
- [x] **Trial,** in throwaway clones of both repos in `$AGENT_HOME/scratch/<agent>/`, with `AGENT_HOME` set to the trial folder and `CODEX_HOME` to an empty one, so that nothing real is touched:
  1. `codex sandbox -c sandbox_mode='"workspace-write"' timeout 20 node <agents clone>/tools/show-ready.mjs`, run in the DeepForagers clone → the same list as without the sandbox, within 5 seconds. Today it is cut off after 20.
  2. `worktree.mjs add <day>-trial --agent codex` outside the sandbox → the folder is in `.codex-worktrees/`. Then, in the sandbox: a file there can be changed, and `.codex/` and `.git/` cannot.
  3. `live.mjs show` in that worktree, then `worktree.mjs remove` → the server is stopped, folder and branch are gone, nothing listens on the port.
  4. The same with a second server started by hand in the worktree → nothing is removed, both servers still run, the message names the port. Stop both afterwards.
  5. `show`, delete the folder by hand, then `hide --repo <old path>` → the server is stopped.
  6. A file with a model name in `skills/.system/` of the `agents` clone → `node --test tools/models.test.mjs` passes, and `git status` is clean.
  7. All tests of the `agents` clone, and DeepForagers's `npm test`.
- [x] **Undo:** `git revert` of the commit in each repo. A Codex worktree that is open at that time has to be finished or removed first.

**Afterwards, with Vijay:** `/show-ready` in a new Codex chat shows the list at once.

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-30 | DeepForagers at `d538b0c8`: `npm test` 799/799 pass; `npm run test:exhaustive -- --unit-only` 158/158 pass; browser tests: none (Process / Tooling). `agents` at `17a5e52` (by Claude Opus 5.6): 70/70 + 488/488 + 25/25 = 583/583 pass. |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | PASS | 2026-12-30 | `agents@e19e8ef` (identical tree to trial WIP `c941345`). Throwaway clones: (1) `show-ready.mjs` in `codex sandbox` matched verbatim (`< 5 s`); (2) `.codex-worktrees/` writable, `.codex/` & `.git/` read-only; (3) `show` + `remove` stopped preview server and deleted folder/branch; (4) second manual server caused `remove` to refuse naming port & PID, both stayed up; (5) `hide --repo <old>` after `rm -rf` stopped server; (6) ignored `skills/.system/` model name passed `models.test.mjs` with clean `git status`. Repeated by Claude (Opus 5.6) at `agents@e19e8ef`, steps 1-6 in throwaway clones: all matched. Step 1 again at `agents@17a5e52`: matched. |
| Local checkpoint commit (`fix(codex-setup): implemented`) | PASS | 2026-12-30 | `8d12a4f9`, `agents@e19e8ef`; fixes at `d538b0c8`, `agents@17a5e52`. Clean git tree before review. |
| `/check-code 20261231 plans/fixes/codex-setup` | PASS | 2026-12-30 | By Claude (Opus 5.6), adversary. Reviewed `b09fe589`, `agents@e19e8ef`, fixes verified at `d538b0c8`, `agents@17a5e52`; standards read: 0 of 7, none touched (tools only); Must-Fix: 0; fixed: S1, S2, N1, N2, N4; listed: N3 (`plans/fixes/findings/20261230-codex-setup/`) |
| `/check-ui` | N/A — nothing shipped changed | | Process / Tooling only |
