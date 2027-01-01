# Fix Spec: Grok parity in shared workflows (`grok-parity`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2027-01-01 | Selected *"Approve the spec"*, to *"Type 1 if you want to approve the spec."* Earlier: *"Write the spec"* after the recommended defaults. *"A — Allow a one-time manual worktree in scratch/grok for this spec only"* |
| 2a — Build & Polish | Done | 2027-01-01 | Antigravity (`Gemini Helium (Medium)`). Implemented in `agents` `1996cc2` (+ round-1 fixes `81f963b`, `.worktrees/grok` at `00a65cb`) and `DeepForagers` `27f51ca6` (`.worktrees/grok` at `260cb27b`). Grok-session `.worktrees/grok/trial` sandbox check hit `.git` write restriction across all workspace folders; Vijay approved outside-sandbox `git worktree add` (see Decision Log). |
| 2b — Checkpoint & Review | PASS | 2027-01-01 | built by Gemini Helium (Medium). Commit (`fix(grok-parity): implemented`): `27f51ca6`, `agents@1996cc2`; fixes verified at `agents@00a65cb`, `DeepForagers@3054e74d`. |
| Archived | Implemented | 2027-01-01 | `agents` merged into `main` at `00a65cb` (615/615 live tests pass). DeepForagers archived into `plans/fixes/shipped/grok-parity/`. |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-31, cross-agent setup for Grok Build. Inventory from this session and from Antigravity.
- **Size:** `L` · shared workflows across two repositories

## 1. Problem & Root Cause
Grok Build already reads the shared rules and skills: `~/.grok/AGENTS.md` points at `$AGENT_HOME/agents/AGENTS.md`, and `~/.grok/skills` points at `$AGENT_HOME/agents/skills`. The closed agent lists still stop at Claude, Antigravity and Codex. On 2027-01-01, `node $AGENT_HOME/agents/tools/worktree.mjs add 20270101-grok-parity-spec --agent grok` failed with `--agent must be claude, antigravity or codex, not "grok"`.

The same closed lists sit in the model roles, bug ids, night checker, live servers, timing labels, and the skill placeholders `--agent <claude|antigravity|codex>`. Grok also has no Type 1 button clause, no commit trailer, no worker/thinker entry, no scratch folder, and no always-on port. A Grok bug-run would currently fall through to Claude's `bug-builder`.

## 2. Proposed Fix & Files Touched

### Scope and approved defaults
Follow `codex-parity`: extend the existing lists and add Grok's own clauses. Do not redesign a shared agent registry. Preserve historical attribution, Claude's night-timer ownership, Antigravity's `inherit` exception, Claude-only `side` and Claude bug-agent frontmatter, and opencode's limited role. Leave Omarchy, home-directory copies, and app code out of this pass.

While adding Grok's port, also put Codex `8130` on the opencode deny lists that still omit it.

| Setting | Approved choice |
| :--- | :--- |
| Identity | CLI key `grok`, display name Grok, scratch under `$AGENT_HOME/scratch/grok/` |
| Worktrees | `.worktrees/grok/<branch>` (user-approved outside-sandbox `git worktree add` while Grok's sandbox blocks `.git` writes) |
| Preview | DeepForagers port `8131`. Reserve it in random-port selection. Never replace another listener. |
| Bug ID | `K.<YYMMDDHHMMSS>`. Keep `C`, `G`, `X`, `O`, and legacy `B`. |
| Attribution | `Co-Authored-By: Grok (<Model Name>) <noreply@x.ai>` using the active human-readable model name, or `Co-Authored-By: Grok <noreply@x.ai>` when unknown. Never guess. |
| Worker / thinker | `Grok 4.7 (Medium)` for both. Keep model values only in `models.json` at runtime. |
| Type 1 buttons | Call `AskQuestion` when a reply ends with a Type 1 line. First option is the step, second is `Not now`. Keep the Type 1 line in the message. A click on the step counts like `1`. Same control for yes/no and 1–3 choices. If `AskQuestion` is unavailable, the Type 1 line is enough. |
| Sub-agents | A new sub-agent, model named in the call. `models.mjs` prints `model \`grok-4.7-medium\`` for Medium. The Grok slug is `modelKey` lowercased, spaces turned into `-`, then `-${effortKey}`. Read the shared `bug-builder.md` / `bug-checker.md`. Never Claude's named agents, never another agent's identity. If that model cannot be started, stop. |

### Behavior by component
1. **Identity and workspace.** Extend the global rules, model configuration, worktree map, timing labels and command help. Use explicit `--agent grok`. Fail clearly on unsupported identities. Ignore `.worktrees/grok/` in both repos. Keep one worktree per branch, day guards, shared permissions and safe removal.
2. **Roles and delegation.** Read worker and thinker through `models.mjs`. Add a `grok` branch in `formatCallLine` that prints `model \`<slug>\``. Build `<slug>` from the parsed spec: take `modelKey`, replace each space with `-`, then append `-${effortKey}`. `Grok 4.7 (Medium)` therefore prints `model \`grok-4.7-medium\``. Do not fall through to Antigravity's `self` line. Preserve Claude frontmatter, Codex `reasoning_effort`, and Antigravity `self`. Verify the model is available before delegation. Never silently substitute a model.
3. **Findings.** Add `K` to generation, attribution, parsing, lookup, card linking, summary, abandonment and cleanup together. A folder with only a K finding must survive cleanup. Update both templates, the micro guide, and DeepForagers ID tests.
4. **Reviews.** Recognize Grok from the spec row, the trailer, and `Grok 4.7`. Exclude every known builder from an independent review. Ask on ambiguous authorship. `night checker` counts Grok and stops saying "three agents".
5. **Daily operations and servers.** Accept `--agent grok` at existing entry points. Read `live_ports` from the project. Keep `8123` untouched. Keep the night timer on Claude. No new schedules.
6. **Instructions.** For every listed skill, extend `--agent` placeholders and add only the Grok-specific sentences: Type 1 buttons, sub-agent start, worktree folder, browser, and the 60-minute timer. Grok uses the built-in browser for ordinary `/check-ui`. Reviewers started by `/check-features` or `/check-daily` still use headless Playwright. If Grok has no wake-up timer, look at the clock when called, as the skill already says for an agent with none.

### File inventory

Shared repo `$AGENT_HOME/agents`. Test files gain equivalent Grok cases where their behavior applies.

- `AGENTS.md` — scratch, Type 1 Grok clause, Grok block, commit trailer, shared-skills sentence, `--agent` list
- `models.json`, `tools/models.mjs`, `tools/models.test.mjs`
- `tools/worktree.mjs`, `tools/worktree.test.mjs`
- `tools/bug-run.mjs`, `tools/bug-run.test.mjs` — accept `grok`; dispatch a new sub-agent that reads the shared builder file
- `tools/bug-id.mjs`, `tools/bug-id.test.mjs` — letter `K` and trailer match
- `tools/project-summary.mjs`, `tools/project-summary.test.mjs` — accept `K` ids
- `tools/night.mjs`, `tools/night.test.mjs`
- `tools/daily.mjs`, `tools/daily.test.mjs`
- `tools/permit.mjs`, `tools/permit.test.mjs`
- `tools/times.mjs`, `tools/times.test.mjs`
- `tools/progress.mjs`, `tools/progress.test.mjs`
- `tools/live.mjs`, `tools/live.test.mjs`
- `tools/old-build.mjs`, `tools/old-build.test.mjs`
- `tools/check-features.mjs`, `tools/check-features.test.mjs` — names, builder patterns, `FIXED` ports including `8131`
- Skills whose text still says `--agent <claude|antigravity|codex>` or names only the three worktree folders: `bug-run` (`SKILL.md`, `references/*`, shared `bug-builder.md` and `bug-checker.md`), `build`, `check-app-health`, `check-code` and `references/fix-and-list.md`, `check-daily`, `check-feature`, `check-features`, `check-micro-fixes`, `check-ui`, `ideate` and `references/fix-feature-spec.md`, `prepare-daily`, `query-daily`, `review-and-report`, `run-micro-batch`, `scaffold-project/templates/plans/fixes/FIX_TEMPLATE.md`, `ship-build`, `verify-build`, `wrap-daily`
- `run-micro-batch/SKILL.md` currently names `8123`, `8124` and `8129` and omits Codex `8130`. Add both `8130` and `8131` there.
- `opencode/opencode.json`, `opencode/opencode-local.json` — deny `8130` and `8131`
- `opencode/commands/check-ui.md`, `opencode/commands/check-code.md`, `opencode/commands/precheck.md` — add Grok to the review-of-record sentences, and add `8130` and `8131` to any port deny list that still omits them
- `.gitignore`

DeepForagers. Preserve shipped plans and historical review rows.

- `AGENTS.md`, `README.md`, `rules/skills/check-daily.md` — port `8131`, try-it links, `live_ports`
- `plans/fixes/FIX_TEMPLATE.md`, `plans/fixes/micro/README.md` — `bug-id.mjs` agent list
- `tests/findings-format.test.ts`, `tests/standards-sync.test.ts` — accept `K` ids
- `.gitignore`

Out of this pass: `skills/side/SKILL.md`, `skills/bug-run/agents/claude/*`, home skill copies, and rewriting old specs.

## 3. Track Checklists

### Tracks A and B
N/A — no app UI, state, drawing, narration, timing or science changes.

### Track C — Process / Tooling
- [x] **Where it lives:** This spec stays in DeepForagers on the day branch `20261231`. Shared code and skill text live in `$AGENT_HOME/agents` and merge into that repo's `main` only on a separate OK that names the repo. DeepForagers operational files go into the day branch. Until `worktree.mjs` accepts `grok`, this spec uses the one-time manual worktree `$AGENT_HOME/scratch/grok/20261231-grok-parity-spec`. The build uses a supported helper, or a later Grok worktree after the helper accepts `grok`.
- [x] **Who runs it:** Vijay and the existing agents. Grok runs the same lifecycle commands with `--agent grok` once the lists accept it. Claude keeps the night timer. No new unattended Grok job.
- [x] **What it can change:** Only the listed tooling, docs, tests and project settings during implementation. At runtime each command keeps its current authority. No home-config edits, no push, no rewrite of old records. The always-on server on `8131` starts only through `live.mjs`.
- [x] **Trial:** Builder and independent reviewer each use fresh clones, as below. Worktree sandbox check recorded (`.git` writes blocked across all workspace folders in Grok's sandbox; user-approved outside-sandbox `git worktree add`).
- [x] **Undo:** Stop new Grok writes. Keep `K` readers until live K findings are gone or still readable. Revert the agents commits on a separate OK, then the DeepForagers commits through the day workflow. Leave the other agents' ports and settings intact.

### Worktree access trial before adoption
Tested in Grok round 3 (2027-01-01): inside Grok's sandbox, `mkdir` and `probe.txt` succeeded under `.worktrees/grok/trial`, while `git worktree add --detach` failed with `Operation not permitted` creating `.git` at `.worktrees/grok/trial`, `.grok/worktrees/trial`, `.claude/worktrees/`, and the workspace root alike. **Decision (2027-01-01, Vijay):** accept `.worktrees/grok/<branch>` as Grok's worktree path; Grok uses user-approved outside-sandbox execution for `git worktree add` (same as Antigravity/Codex when `.git` is read-only inside the sandbox). No automatic fallback to another agent's folder.

### Trial commands
Run from the committed DeepForagers build worktree. `TOOLS_TREE` is the committed agents build worktree. No live data changes.

```bash
set -eu
: "${AGENT_HOME:?}" "${TOOLS_TREE:?}"
mkdir -p "$AGENT_HOME/scratch/grok"
trial=$(mktemp -d "$AGENT_HOME/scratch/grok/$(date +%Y%m%d)-parity-XXXXXX")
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
npm ci
npm run build
tools="$trial/agents/tools"
for agent in claude antigravity codex grok; do
  node "$tools/models.mjs" worker --agent "$agent"
  node "$tools/models.mjs" thinker --agent "$agent"
  node "$tools/worktree.mjs" add "$day-parity-$agent" --agent "$agent"
  node "$tools/bug-id.mjs" new --agent "$agent"
  node "$tools/worktree.mjs" remove "$day-parity-$agent" --into "$day"
done
node "$tools/worktree.mjs" list
git status --short
npm test
node "$tools/live.mjs" status --agent grok
```

Expect four distinct owned paths, Grok role line `model \`grok-4.7-medium\``, unique `C`/`G`/`X`/`K` ids, and clean removal of the trial branches only. Both suites must pass. `live.mjs status --agent grok` must name port `8131` once `live_ports` includes it, without starting a server. The other tools' `--agent grok` paths (`times`, `progress`, `night`, `daily`, `permit`, `old-build`, `check-features`) are covered by `node --test tools/*.test.mjs`. Do not invoke real daily operations as a trial.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2027-01-01 | DeepForagers at `68358054`: 801/801 essential unit pass, 159/159 exhaustive unit pass; browser tests: N/A — nothing that players see was changed. `agents` at `81f963b`: 606/607 pass, 1 skipped, 0 fail. |
| Live browser check | N/A — nothing shipped in the app | | |
| Trial (`Process / Tooling` only) | PASS (user accepted: M3) | 2027-01-01 | Round 3 clone trial at `agents@00a65cb` / `DeepForagers@260cb27b`: `agents` 606/607 pass (1 skipped), DeepForagers 801/801, Grok worktree under `.worktrees/grok`, ``model `grok-4.7-medium` ``, IDs `C.270101010119` `G.270101010120` `X.270101010121` `K.270101010122`, `live.mjs status --agent grok` named `8131`. Sandbox checkout still cannot write `.git`; user accepted outside-sandbox `git worktree add`. |
| Local checkpoint commit (`fix(grok-parity): implemented`) | Done | 2027-01-01 | `27f51ca6`, `agents@1996cc2` (later commits: `agents@81f963b`, `00a65cb`; `DeepForagers@260cb27b`, `4cc85cea`, `3054e74d`) — clean git tree in both worktrees. |
| `/check-code 20270101 plans/fixes/grok-parity` | PASS | 2027-01-01 | By Grok (Grok 4.7 Medium), adversary. Reviewed `3054e74d`, `agents@00a65cb`; standards read: 0 of 7, not touched: visual/audio standards; Must-Fix: 0; open: none; M3 verified after user confirmation; S4, S5 verified; S6 withdrawn; listed: N1 (optional: add exact reviewer-chat confirmation wording to Decision Log). Report: `.reports/fixes/grok-parity-grok-round-7.md`. |
| `/check-ui` | N/A — nothing shipped changed | | Tooling trial replaces UI review |

## Decision Log
| Date | Gate | User's words | Decision and reason |
| :--- | :--- | :--- | :--- |
| 2026-12-31 | Ideation | *"can you take a look at the skills and agent definitions to see where all grok specific definitions need to be added"* | Inventory first. No edits. |
| 2027-01-01 | Ideation | Selected *"Start /ideate for Grok agent definitions"* | Open `/ideate`. Stay chat-only until a spec is asked for. |
| 2027-01-01 | Defaults | Selected the recommended package | `grok`, letter `K`, port `8131`, `.grok/worktrees`, `Grok 4.7 (Medium)` for both roles, trailer with the model name. |
| 2027-01-01 | Draft | Selected *"Write the spec"* | Write `DESIGN.md` only. No implementation. |
| 2027-01-01 | Worktree | Selected *"A — Allow a one-time manual worktree in scratch/grok for this spec only"* | **Overrides global §6 worktree creation for this spec only:** the helper rejects `grok`. Use `$AGENT_HOME/scratch/grok/20261231-grok-parity-spec`. |
| 2027-01-01 | Spec approved | Selected *"Approve the spec"*, to *"Type 1 if you want to approve the spec."* | Spec approved. Ready to build. No implementation in this turn. |
| 2027-01-01 | Spec review | Selected *"Apply the verified spec edits"* | Round 1 Antigravity findings applied in the spec only: remote day lookup, opencode `check-code.md` and `precheck.md`, Grok slug rule, `live.mjs status` in the trial, drop unused `bug-list.mjs` line, name ports `8130` and `8131` in `run-micro-batch`. No implementation. |
| 2027-01-01 | Plan change | *"B) can we change the worktree location for grok to .worktrees/grok"*, then *"1"* | Changed Grok's worktree folder from `.grok/worktrees` to `.worktrees/grok` in both repos after Grok's round-2 sandbox note. Re-check needed on the updated commit. |
| 2027-01-01 | Round-3 M3 | Selected *"(Recommended) A: Accept .worktrees/grok and allow outside-sandbox git worktree add for Grok (fix S4 too)"* | Grok's sandbox blocks creating `.git` across every workspace folder (not specific to `.worktrees/grok`). Keep `.worktrees/grok` and allow user-approved outside-sandbox `git worktree add` for Grok. |
