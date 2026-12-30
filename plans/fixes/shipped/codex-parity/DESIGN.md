# Fix Spec: Codex parity in shared workflows (`codex-parity`)

Status: Implemented

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-30 | “i approve of the rest of your choices from above. only change was for the worktree” |
| 2a — Build & Polish | Built | 2026-12-30 | Codex, isolated branches. Independent review pending. |
| 2b — Checkpoint & Review | PASS | 2026-12-30 | a555d15b, agents@024c968d, built by Codex (GPT-6). Antigravity verified M1 and S1 at agents@4b132490. |
| Archived | Implemented | 2026-12-30 | Approved for archival. Shared agents main at 4b132490. |

- **Track:** Process / Tooling
- **Source:** Vijay, 2026-12-30, cross-agent compatibility
- **Size:** L · shared workflows across two repositories

## 1. Problem & Root Cause

Codex can read the common rules and skills. Running the same commands can fail or produce the wrong identity. For example, `live.mjs status --agent codex` failed during the daily query. The port lookup in `tools/old-build.mjs:57` rejects unconfigured agents. `tools/worktree.mjs:19,89` has no Codex folder and rejects the agent before creating a worktree. `tools/times.mjs:87` can report an unknown agent instead.

Two-agent assumptions also affect decisions. The reviewer suggestion in `tools/check-features.mjs:224` has two outcomes. `tools/night.mjs:120–133` counts only two builders. A new bug prefix can leave findings invisible to summaries or cause cleanup to remove a folder containing a live finding.

## 2. Proposed Fix & Files Touched

### Scope and approved defaults

Start with tracked files containing both Claude and Antigravity and no Codex, case-insensitive. Review each occurrence by purpose. Preserve agent-specific exceptions, historical attribution, existing spec decisions, OpenCode's limited role and Claude's timer ownership. Leave Omarchy, home-directory copies, the app, a general registry redesign and Claude-only side sessions out of this pass.

| Setting | Approved choice |
| --- | --- |
| Identity | CLI key `codex`, display name Codex, scratch under `$AGENT_HOME/scratch/codex/` |
| Worktrees | Prefer `.codex/worktrees/<branch>` for consistency with Claude and Antigravity. Adoption blocked pending the sandbox trial below. |
| Preview | DeepForagers port 8130, pending availability at build time. Reserve it in random-port selection. Never replace another listener. |
| Bug ID | `X.<YYMMDDHHMMSS>`, keeping the existing shared, atomic digit reservation |
| Attribution | `Co-Authored-By: Codex <noreply@openai.com>`  |
| Worker / thinker | `gpt-6.3-astra (Medium)` for both based on the current session's supported models. Keep model values solely in models.json at runtime. |

### Behavior by component

1. **Identity and workspace.** Extend the global rules, model configuration, worktree map, timing labels and command help. Use explicit agent arguments throughout Codex workflows. Keep defaults for existing callers. Fail clearly on unsupported identities. Keep one worktree per branch, existing day guards, shared permissions and safe removal checks. Ignore the new worktree folder in both repos.
2. **Roles and delegation.** Read worker and thinker through models.mjs. Format Codex calls with the supported model and reasoning effort plus the applicable shared agent instructions. Preserve Claude frontmatter and Antigravity self handling. Verify availability and authorization before delegation. Stop with the missing capability if either is absent. Never silently substitute a model, inherit another agent's identity or claim an unperformed review. Use Codex's available browser and approval controls where the skill requires them. Preserve the project's reviewer-specific browser rules.
3. **Findings.** Update generation, attribution, parsing, lookup by suffix, card linking, summary, abandonment and cleanup together. Retain C, G, O, legacy B and F-number records. A folder with only an X finding must survive cleanup. Keep unknown formats safe from automatic deletion. Update both templates and the micro guide.
4. **Reviews.** Prefer explicit builder identity, retaining historical model recognition. For each feature exclude every known builder from independent review. Ask on ambiguous authorship. Recommend eligible reviewers with the fewest relevant contributions, listing ties. If none qualify, stop. Test mixed authors, missing identities and shared models. OpenCode first passes retain their current status. Update only the handoff wording in its three commands.
5. **Daily operations and servers.** Accept explicit Codex identity at existing entry points. Preserve exact user words, permits, existing timer restrictions and all merge and push gates. No new schedules. Read live_ports from the project. Status is read-only. Report a missing or stale preview honestly. Keep user port 8123 untouched and leave other agents' processes alone. Test server ownership with fixtures.
6. **Instructions.** For every listed skill check command examples, model lookup, review handoffs, timers, attribution, session recovery and failure paths. Select shared instructions from $AGENT_HOME/agents/skills. Preserve product-specific directions where appropriate. For unavailable session history use saved project records or ask for missing context. Explain each unchanged candidate in the build review.

### File inventory

Shared repo `$AGENT_HOME/agents` at `fd3e537`. The 54 direct matches are review candidates. Test files gain equivalent Codex cases where their behavior applies.

- `AGENTS.md`
- `models.json`
- `opencode/commands/check-code.md`
- `opencode/commands/check-ui.md`
- `opencode/commands/precheck.md`
- `skills/bug-run/SKILL.md`
- `skills/bug-run/agents/bug-builder.md`
- `skills/bug-run/agents/bug-checker.md`
- `skills/bug-run/references/abandon.md`
- `skills/bug-run/references/fix.md`
- `skills/bug-run/references/prepare.md`
- `skills/bug-run/references/qualify.md`
- `skills/build/SKILL.md`
- `skills/check-app-health/SKILL.md`
- `skills/check-code/SKILL.md`
- `skills/check-code/references/fix-and-list.md`
- `skills/check-daily/SKILL.md`
- `skills/check-feature/SKILL.md`
- `skills/check-features/SKILL.md`
- `skills/check-micro-fixes/SKILL.md`
- `skills/check-ui/SKILL.md`
- `skills/ideate/SKILL.md`
- `skills/ideate/references/fix-feature-spec.md`
- `skills/prepare-daily/SKILL.md`
- `skills/query-daily/SKILL.md`
- `skills/review-and-report/SKILL.md`
- `skills/run-micro-batch/SKILL.md`
- `skills/scaffold-project/templates/plans/fixes/FIX_TEMPLATE.md`
- `skills/ship-build/SKILL.md`
- `skills/verify-build/SKILL.md`
- `skills/wrap-daily/SKILL.md`
- `tools/bug-id.mjs`
- `tools/bug-id.test.mjs`
- `tools/bug-run.mjs`
- `tools/bug-run.test.mjs`
- `tools/check-features.mjs`
- `tools/check-features.test.mjs`
- `tools/check-micro-batch.test.mjs`
- `tools/daily.mjs`
- `tools/daily.test.mjs`
- `tools/live.mjs`
- `tools/live.test.mjs`
- `tools/models.mjs`
- `tools/models.test.mjs`
- `tools/night.mjs`
- `tools/night.test.mjs`
- `tools/old-build.mjs`
- `tools/old-build.test.mjs`
- `tools/permit.mjs`
- `tools/permit.test.mjs`
- `tools/times.mjs`
- `tools/times.test.mjs`
- `tools/worktree.mjs`
- `tools/worktree.test.mjs`

DeepForagers at `31d8acfa`. Six operational matches from 112 tracked matches. Preserve the other 106 plan and record files, including explicit builder restrictions. Flag conflicts for Vijay instead of rewriting prior agreements.

- `AGENTS.md`, `README.md`, `rules/skills/check-daily.md` — preview ownership, commands and live_ports.
- `plans/fixes/FIX_TEMPLATE.md`, `plans/fixes/micro/README.md` — bug commands.
- `tests/standards-sync.test.ts` — validate IDs, error messages and example cases. Keep CLAUDE.md import checks.

Necessary indirect dependencies outside the text filter, approved for inclusion:

- Shared `tools/project-summary.mjs` and `tools/project-summary.test.mjs` — recognize X in summary tables and validate legacy records.
- DeepForagers `tests/findings-format.test.ts` — accept permanent X IDs.
- Both repos' `.gitignore` — exclude the selected worktree directory. Leave existing untracked system skills untouched.

## 3. Track Checklists

### Tracks A and B
N/A — no app UI, state, drawing, narration, timing or science changes.

### Track C — Process / Tooling

- [x] **Where it lives:** DeepForagers owns this spec and project changes on the active day branch via a dedicated build branch. Shared changes use a separate worktree from agents main and require a separate explicit agents merge approval. Use an already supported agent for the first build worktrees while the old helper is installed. The one-time manual exception ends with this spec worktree.
- [x] **Who runs it:** Vijay and existing authorized system users invoke the same lifecycle commands in Claude, Antigravity or Codex. No service account or unattended Codex job. Claude or Antigravity creates the first build worktrees.
- [x] **What it can change:** Only the listed tooling, docs, tests and project settings during implementation. At runtime retain each command's existing authority over cards, reports, timing records, branches and owned processes. Only existing authorized cleanup may remove merged clean worktrees, merged branches and empty findings folders. No home config edits, remote operations or record migrations.
- [x] **Trial:** Builder and independent reviewer each use fresh clones as below. Record both commits and actual results. Run the project parser updates before enabling X writes in shared tooling.
- [x] **Undo:** Stop new Codex writes. Inventory X findings and active Codex worktrees before rollback. Preserve ID readers and worktree support until all live records and branches remain accessible. Revert the recorded agents implementation commits via an agents worktree and separate approval, then the DeepForagers integration commits via the day workflow. Keep previous records and other agents' settings intact.

### Worktree access trial before adoption

On 2026-12-30 the host showed a writable filesystem and owner access, while the ordinary DeepForagers sandbox mounted `.codex` read-only. The [default sandbox](https://developers.openai.com/codex/agent-approvals-security/) protects descendants recursively. Changing Unix modes alone cannot fix this. [Permission profiles](https://developers.openai.com/codex/permissions/) support narrower paths in general. Whether this client can grant this particular subtree remains unverified.

With separate approval for any local configuration change, test only a narrowly scoped worktree directory in each repo. Preserve protection of configuration, credentials and Git metadata. In a fresh ordinary sandbox rooted at each repo, use a disposable checkout under the proposed path, with WT set to its absolute path. Run without escalation:

```bash
set -eu
test -d "$WT"
test "$(realpath "$WT")" = "$(pwd -P)/.codex/worktrees/$(basename "$WT")"
test ! -w .codex
test ! -w .git
probe=$(mktemp "$WT/parity-access.XXXXXX")
printf 'trial\n' > "$probe"
chmod g+rwX "$probe"
grep -qx trial "$probe"
rm -- "$probe"
```

Verify ordinary source edits and builds in the disposable checkout. A successful command outside the sandbox or inside a nested scratch clone does not establish access from the real project. If blocked, stop before switching the helper default and return to Vijay for a location decision. No automatic fallback to `.codex-worktrees/`, broad permission changes or new manual worktree exception.

### Trial commands

Run in Bash from the committed DeepForagers build worktree. Set TOOLS_TREE to the absolute path of the committed agents build worktree. Use a separate scratch directory per run. No live data changes. The clone contains actual current project plans and branch history.

```bash
set -eu
: "${AGENT_HOME:?}" "${TOOLS_TREE:?}"
mkdir -p "$AGENT_HOME/scratch/codex"
trial=$(mktemp -d "$AGENT_HOME/scratch/codex/$(date +%Y%m%d)-parity-XXXXXX")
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
for agent in claude antigravity codex; do
  node "$tools/models.mjs" worker --agent "$agent"
  node "$tools/models.mjs" thinker --agent "$agent"
  node "$tools/worktree.mjs" add "$day-parity-$agent" --agent "$agent"
  node "$tools/bug-id.mjs" new --agent "$agent"
  node "$tools/worktree.mjs" remove "$day-parity-$agent" --into "$day"
done
node "$tools/worktree.mjs" list
git status --short
npm test
```

Expect three distinct owned paths, the selected role values, unique C/G/X IDs and clean removal of the trial branches only. Both suites must pass. Exercise rejection, reviewer selection, exact-word permits, collision handling, ID retention, unknown agents, timing and port ownership in isolated tests. Do not invoke real daily operations as a trial.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-30 | DeepForagers cd30e3fc, typecheck and build passed, 780/780 unit tests. Exhaustive unit tests 133/133. No app browser tests selected by local-tests.mjs for this tooling change. Shared agents@4b132490, 576/576 including 8 browser cases with SHOTS_TEST_REPO set to the project worktree. |
| Trial | PASS | 2026-12-30 | Antigravity independently repeated role lookup, C/G/X IDs, worktree creation and removal, and DeepForagers 780/780 at cd30e3fc in round 1. Round 2 verified both fixes at agents@4b132490. Builder repeated §3 in fresh clones at those heads. See limits below. |
| Local checkpoint commit | Committed | 2026-12-30 | a555d15b, agents@024c968. Typecheck, build and 51 selected tests passed. |
| `/check-code 20261230` | PASS | 2026-12-30 | By Antigravity (Gemini Helium (Medium)), adversary. Reviewed cd30e3fc, agents@024c968d, fixes verified at agents@4b132490; standards read: 0 of 7, not canvas-callouts-spec.md, dimensional-rendering-spec.md, episode-pacing-and-continuity-spec.md, episode-platform-and-ux-spec.md, episode-soundscape-spec.md, high-speed-replay-spec.md, x-ray-spec.md; Must-Fix: 0; verified: M1, S1; open: none |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-30 | Tooling trial replaces UI review. |

### Independent review and limits

- Round 1 identified M1, missing model-only co-builders, and S1, directory creation before the access check. Commit agents@4b132490 fixed both with regression tests. Round 2 verified both and returned PASS with no open findings.
- Reviewer sandbox results were 564/567 with one skip in round 1 and 96/98 focused tests in round 2. The port rebind and child exit checks failed in both rounds. Both passed in the builder’s 98/98 focused and 576/576 full runs. Only the builder ran the eight browser cases. The reviewer reused the unchanged project trial in round 2.
- Persistent sandbox settings, actual Codex delegation, live daily operations and production preview startup remain untested. The per-checkout sandbox trial used temporary permissions only.

## Decision Log

| Date | Gate | User's words | Decision and reason |
| --- | --- | --- | --- |
| 2026-12-30 | Scope | “yes lets first address all the files where there are entries for claude and antigravity and none for codex” | Focus on shared parity first. Defer OS integration and broad redesign. |
| 2026-12-30 | Worktree | “B” to “Allow a one-time manual Git worktree for the Codex spec only” | **Overrides global §6 worktree creation for this spec only:** the helper rejects Codex. Use the isolated scratch worktree instead of another agent's identity. |
| 2026-12-30 | Draft | “1” to “Type 1 if you want to write the Codex parity spec using /ideate.” | Draft only. No approval of defaults, implementation or merge. |
| 2026-12-30 | Worktree preference | “B” to “Pursue `.codex/worktrees/` and verify sandbox compatibility before adopting it.” | Prefer the same layout as the other agents. Defer adoption until the access trial passes. |
| 2026-12-30 | Spec approved | “i approve of the rest of your choices from above. only change was for the worktree” | Approve the scope, trial, undo, bootstrap and defaults with the preferred .codex/worktrees/ path conditional on sandbox verification. Implementation remains pending. |
| 2026-12-30 | Build start | “go” then “use agy instead” | Antigravity created both worktrees after Claude authentication failed. Codex implemented the changes. |
| 2026-12-30 | Verification start | “1” to “Type 1 if you want to run verify-build.” | Start verification only. |
| 2026-12-30 | Archive approval | “1 — Approve DeepForagers archival and start /ship-build” | Archive after the agents merge. M1 and S1 fixed at agents@4b132490 and independently verified. No open findings. |
| 2026-12-30 | Agents merge | “A” to “A — Approve the agents merge with that exception” | **Overrides /ship-build clean-target check:** allow only the existing untracked skills/.system/ directory during the fast-forward to 4b132490. Leave it untouched. |
| 2026-12-30 | Live test exception | “A” to “A — Accept this specific live-only failure and continue archival” | **Overrides /ship-build live test stop for this run only:** 575/576 passed. The model-name scanner flagged 10 untracked files under skills/.system/ and tools/reports/, zero tracked files. Clean clone 576/576. Scanner and local files unchanged. |

## Builder notes

- The local check passed typecheck, build and 48 selected tests. The first clone lacked dist files. The trial now builds immediately after npm ci as required for fresh checkouts.
- The clone had no matching Playwright browser. In the agents worktree, with PROJECT_TREE pointing to the DeepForagers build worktree, ran `SHOTS_TEST_REPO="$PROJECT_TREE" node --test --test-name-pattern='puts the same moment|with a browser' tools/old-build.test.mjs tools/shots.test.mjs`. All eight passed.
- The read-only query trial with local main and collecting branches found two features, five fixes and seven tools. Codex reported no preview on 8130 and left no scratch directory. Its server remains off.
- The temporary sandbox trial passed for an exact checkout grant in both repositories. Parent and Git metadata were protected. A broad directory grant exposed nested Git metadata, so do not use it. No persistent settings changed. New sessions still need an appropriate per-checkout grant.
- Timing began during local checks because the installed clock did not support Codex. No live integration, delegated model execution or real daily operations were used as a trial.
