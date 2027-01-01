# Fix Spec: Unify agent worktrees under `.worktrees/` (`unify-worktrees`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2027-01-01 | `"1"`, to *"Type 1 if you want to approve the spec."* Earlier: *"can we also make a similar change: Claude -> .worktrees/claude, Antigravity -> .worktrees/gemini, Codex -> .worktrees/codex"* then *"ok. pls write a spec for that, we can take care of that immediately after."* |
| 2a — Build & Polish | Done | 2027-01-01 | Grok (`Grok 4.7`). Implemented in `agents` `d53577a` and DeepForagers `da73fcbf`. New worktrees go to `.worktrees/<agent>/`; legacy folders stay ignored and scanned. |
| 2b — Checkpoint & Review | PASS | 2027-01-01 | Built by Grok 4.7. Commit (`fix(unify-worktrees): implemented`): `da73fcbf`, `agents@d53577a`. Reviewed by Antigravity (Gemini Helium (Medium)), adversary. |
| Archived | Implemented | 2027-01-01 | Selected *"Archive it and run ship-build"*, then *"Merge it into main of the agents repo"*. `agents` merged into `main` at `d53577a` (606/607 live tests pass, 1 skipped). DeepForagers archived into `plans/fixes/shipped/unify-worktrees/`. |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2027-01-01, follow-up to `grok-parity` (which moved Grok to `.worktrees/grok`).
- **Size:** `M` · path-map and doc/test updates across two repositories, plus transition guard for existing live worktrees

## 1. Problem & Root Cause
After `grok-parity` moves Grok to `.worktrees/grok`, the four agents use inconsistent top-level worktree folders:

| Agent | Current folder | Proposed folder |
| :--- | :--- | :--- |
| `claude` | `.claude/worktrees` | `.worktrees/claude` |
| `antigravity` | `.gemini/worktrees` | `.worktrees/gemini` |
| `codex` | `.codex-worktrees` | `.worktrees/codex` |
| `grok` | `.worktrees/grok` (after `grok-parity`) | `.worktrees/grok` |

Keeping one shared `.worktrees/` root makes all four agents easy to locate, ignore, and scan consistently.

## 2. Proposed Fix & Files Touched

### Scope and migration rules
1. **Depends on `grok-parity`:** build after `grok-parity` is merged into `agents` `main` and DeepForagers' day branch.
2. **Update `FOLDERS` in `tools/worktree.mjs`:**
   - `claude: '.worktrees/claude'`
   - `antigravity: '.worktrees/gemini'`
   - `codex: '.worktrees/codex'`
   - `grok: '.worktrees/grok'` (already set by `grok-parity`)
3. **Preserve Codex writable preflight:** in `addWorktree`, keep the ancestor writability preflight for `FOLDERS.codex` so a read-only `.worktrees/codex` (or `.worktrees`) fails clearly before creating directories or a branch.
4. **Keep legacy folders ignored and scanned during transition:**
   - Add `.worktrees/` (or the four explicit subfolders) to `.gitignore` in both repos **while keeping** `.claude/worktrees/`, `.gemini/worktrees/`, and `.codex-worktrees/` ignored until all existing worktrees under those paths are removed.
   - In `skills/ship-build/SKILL.md`, scan both `.worktrees/` and the three legacy folders until no legacy worktrees remain.
5. **Do not auto-move live worktrees:** existing worktrees under `.claude/worktrees/` and `.gemini/worktrees/` stay where they are until their owners finish/remove them; `worktree.mjs open()` already returns existing worktrees from `git worktree list`, so in-flight branches keep working seamlessly.
6. **Sandbox check per agent:** before removing legacy support, each agent (`claude`, `antigravity`, `codex`) checks in a fresh session rooted at each repo that its `.worktrees/<name>/trial` path is writable without widening permissions.

### File inventory

Shared repo `$AGENT_HOME/agents`:
- `tools/worktree.mjs` — update `FOLDERS` for `claude`, `antigravity`, `codex` (keep Codex preflight on `FOLDERS.codex`)
- `tools/worktree.test.mjs`, `tools/bug-run.test.mjs`, `tools/bug-run-merge-each-bug.test.mjs`, `tools/daily.test.mjs`, `tools/models.test.mjs`, `tools/night.test.mjs`, `tools/times.test.mjs` — update worktree path assertions and `.gitignore` fixtures to `.worktrees/<name>` (note: `models.test.mjs` keeps its regex comment accurate if updated)
- `AGENTS.md` — update Codex (and any other agent) worktree path mentions
- `skills/check-app-health/SKILL.md` — list `.worktrees/claude`, `.worktrees/gemini`, `.worktrees/codex`, `.worktrees/grok`
- `skills/check-features/SKILL.md` — list `.worktrees/claude`, `.worktrees/gemini`, `.worktrees/codex`, `.worktrees/grok`
- `skills/ship-build/SKILL.md` — scan `.worktrees/` **plus** legacy `.claude/worktrees/`, `.gemini/worktrees/`, `.codex-worktrees/` during transition
- `.gitignore` — add `.worktrees/` (keep legacy entries until drained)

DeepForagers:
- `.gitignore` — add `.worktrees/` (keep legacy `.claude/worktrees/`, `.gemini/worktrees/`, `.codex-worktrees/` until drained)

Out of this pass: moving or deleting existing live worktrees, changing `scratch/live/` paths, changing `scratch/<agent>/` tool-repo worktree paths, or rewriting shipped specs.

## 3. Track Checklists

### Tracks A and B
N/A — no app UI, state, drawing, narration, timing or science changes.

### Track C — Process / Tooling
- [x] **Where it lives:** Spec in DeepForagers (`plans/fixes/unify-worktrees/DESIGN.md`); implementation in `$AGENT_HOME/agents` (`main`, separate OK required) and DeepForagers `.gitignore` (day branch).
- [x] **Who runs it:** Claude, Antigravity, Codex, and Grok via `tools/worktree.mjs` and lifecycle skills.
- [x] **What it can change:** Only where **newly created** worktrees are placed (`.worktrees/<agent>/<branch>`). Existing worktrees stay untouched and remain ignored. No deletions, pushes, or `main` changes at runtime.
- [x] **Trial:** Fresh throwaway clones of both repos verifying all four agents create distinct `.worktrees/<name>/<branch>` paths, pass `git check-ignore`, allocate unique IDs, remove cleanly, and pass both suites.
- [x] **Undo:** Revert the `agents` commit (separate OK) and DeepForagers `.gitignore` commit. Legacy worktrees continue working untouched throughout.

### Trial commands
Run from the committed DeepForagers build worktree. `TOOLS_TREE` is the committed agents build worktree. No live data changes.

```bash
set -eu
: "${AGENT_HOME:?}" "${TOOLS_TREE:?}"
trial=$(mktemp -d "$AGENT_HOME/scratch/antigravity/$(date +%Y%m%d)-unify-XXXXXX")
trap 'chmod -R g+rwX "$trial"' EXIT
git clone --no-local "$TOOLS_TREE" "$trial/agents"
git clone --no-local . "$trial/DeepForagers"
export AGENT_HOME="$trial"
cd "$trial/agents"
git rev-parse HEAD
node --test tools/*.test.mjs
cd "$trial/DeepForagers"
git rev-parse HEAD
day=$(git branch -r --format='%(refname:short)' | sed -nE 's|^origin/([0-9]{8})$|\1|p' | sort | tail -1)
test -n "$day"
git switch -c "$day" HEAD
tools="$trial/agents/tools"
for agent in claude antigravity codex grok; do
  node "$tools/worktree.mjs" add "$day-unify-$agent" --agent "$agent"
  node "$tools/worktree.mjs" remove "$day-unify-$agent" --into "$day"
done
node "$tools/worktree.mjs" list
git status --short
```

Expect:
- `claude` → `.worktrees/claude/<day>-unify-claude`
- `antigravity` → `.worktrees/gemini/<day>-unify-antigravity`
- `codex` → `.worktrees/codex/<day>-unify-codex`
- `grok` → `.worktrees/grok/<day>-unify-grok`
- All four removed cleanly; `node --test tools/*.test.mjs` passes; `git status --short` is empty.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2027-01-01 | DeepForagers at `e5fb8738`: typecheck, build, 801/801 essential unit pass, 159/159 exhaustive unit pass; browser tests: none, nothing that players see was changed. `agents` at `d53577a`: 606/607 pass, 1 skipped, 0 fail. |
| Live browser check | N/A — nothing shipped in the app | | |
| Trial (`Process / Tooling` only) | PASS | 2027-01-01 | By Antigravity (Gemini Helium (Medium)), adversary. Cloned DeepForagers `e5fb8738` and `agents@d53577a` (branch `20270101-unify-worktrees` from `/data/agent-home/agents`; scratch worktree was not mounted) into `/tmp/20270101-unify-0hcb1R`. All 4 agents created `.worktrees/{claude,gemini,codex,grok}/20270101-unify-<agent>`, all hit `.gitignore:21:.worktrees/`, all removed cleanly, `git status --short` empty. Reviewer `agents` tests: 604/607 pass, 1 skipped; 2 sandbox failures (`check-features.test.mjs:55` EADDRINUSE, `daily.test.mjs:205`). Builder full run at `d53577a`: 606/607 pass, 1 skipped, 0 fail. |
| Local checkpoint commit (`fix(unify-worktrees): implemented`) | Done | 2027-01-01 | `da73fcbf`, `agents@d53577a`. Clean git tree. |
| `/check-code 20270101 plans/fixes/unify-worktrees` | PASS | 2027-01-01 | By Antigravity (Gemini Helium (Medium)), adversary. Reviewed `e5fb8738`, `agents@d53577a`; standards read: 0 of 7, not touched (tooling only); Must-Fix: 0; open: none |
| `/check-ui` | N/A — nothing shipped changed | | Tooling trial replaces UI review |

## Decision Log
| Date | Gate | User's words | Decision and reason |
| :--- | :--- | :--- | :--- |
| 2027-01-01 | Ideation | *"can we also make a similar change: Claude -> .worktrees/claude, Antigravity -> .worktrees/gemini, Codex -> .worktrees/codex"* | Draft as a separate follow-up spec to `grok-parity`. Keep legacy paths ignored/scanned during transition and do not auto-move live worktrees. |
| 2027-01-01 | Draft | *"ok. pls write a spec for that, we can take care of that immediately after."* | Write `plans/fixes/unify-worktrees/DESIGN.md` in `20270101-unify-worktrees-spec` worktree. No implementation yet. |
| 2027-01-01 | Spec approved | `"1"`, to *"Type 1 if you want to approve the spec."* | Spec approved (`Implementation Ready`). Ready to build after `grok-parity` merges. |
| 2027-01-01 | Archive | Selected *"Archive it and run ship-build"* | Archive the verified tool in the home repo. |
| 2027-01-01 | Agents main | Selected *"Merge it into main of the agents repo"* | Separate OK to fast-forward `agents` `main` to `d53577a`. |
