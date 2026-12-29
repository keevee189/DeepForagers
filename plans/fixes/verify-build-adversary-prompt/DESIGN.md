# Fix Spec: Default `--for-adversary=true` in `/verify-build` (`verify-build-adversary-prompt`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-29 | Vijay: *"spec approved"* |
| 2a — Build & Polish | In progress | 2026-12-29 | Updated during live polish per Vijay's direction (Decision Log) to default `--for-adversary=true` for episodes, features, and tools (`--for-adversary=false` to opt out) and `false` for single fixes. |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(verify-build-adversary-prompt): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-29 (during `atlas-clear-initial-focus` `/verify-build` handoff): *"you should always provide the prompt for adversarial review as part of the verify-build output"*; refined during Phase 2a live polish: *"also there was an input variable to enable this before. can you tell me what that was. If you find it, set it to true by default. If it is not needed, the user can explicitly set it to false when he runs the verify-build"*, *"i think it is --for-adversary"*

## 1. Problem & Root Cause
In `$AGENT_HOME/agents/skills/verify-build/SKILL.md`, `--for-adversary` was opt-in (`false` by default). Running plain `/verify-build` on an episode, feature, or tool ran a local Step 2 reviewer instead of pausing after Step 1 with the round-1 `/review-and-report` block for the other agent — requiring the user to remember `--for-adversary` every time or ask for the handoff prompt in an extra turn afterwards.

## 2. Proposed Fix & Files Touched
Update `$AGENT_HOME/agents/skills/verify-build/SKILL.md` so `--for-adversary[=true|false]` is **on (`true`) by default** for episodes, features, and tools, and **off (`false`) by default** for single fixes:
- **Defaults & opt-out:**
  - Episodes, features, and tools (`Track: Process / Tooling`): `--for-adversary=true` by default; pass `--for-adversary=false` to skip the adversarial stop and run the local Step 2 reviewer instead.
  - Single fixes (`plans/fixes/`, not a tool): `--for-adversary=false` by default so fixes still auto-ship straight through `/verify-build` → `/ship-build`; pass `--for-adversary` / `--for-adversary=true` to pause at Step 1 for an adversary (which also disables Step 6.4 auto-shipping).
  - Never applies with `--answer`, bug runs, or micro batches (`--all-micro-issues` / `--cards`), which have reviews of their own.
  - Preserve the approved wording-only tool exception (`N/A — wording only` Trial line with no behavior change skips both the adversarial stop and the sub-agent review).
- **When `--for-adversary` is active (`true`):**
  - Run Step 1 (local tests, checkpoint commit — squashing tool WIP commits first — and builder's trial in a throwaway copy for a tool).
  - Skip Step 2's local reviewer (the adversary takes its place so the build is not reviewed twice).
  - Print the standalone round-1 `/review-and-report` code block (`$AGENT_HOME/agents/skills/review-and-report/SKILL.md` §4: one trailing code block, ≤ 40 lines, facts only, no user approval inside, `Not checked:` never omitted, spec path, worktree path, repo branch/base/merge-base/head/checkpoint commits, spec items to check, trial cases in a throwaway clone for tools, exact test command + normal `AGENT_HOME` + counts + last-passing commit, what to hand back, and read-only limits including no edits/merges/pushes/archiving/fixed ports), run `times wait verify-build`, and **stop**.
  - After the adversary's `PASS`, resume `/verify-build` from Step 3 (`/check-ui` if shipped files changed, full test run in Step 5, record in Step 6) and stop for the user at Step 6.5 without printing a second `/review-and-report` block.
- **When `--for-adversary=false`** (explicit opt-out on episodes/features/tools, or default on single fixes):
  - Run Step 2 locally (self-review/sub-agent for episodes/features, new `thinker` sub-agent for tools, `daily`/`daily_feature` rules for single fixes) and continue through Steps 3–6 without emitting an adversarial prompt at Step 1 or Step 6.5 (`/review-and-report` remains available on demand).
- **Clean up cross-references:** Update frontmatter `description`, Step 2 intro note, `### Tools` (`What the sub-agent gets` points to `## --for-adversary[=true|false]` as the single source of truth), and Step 6.5 (remove the redundant *Tools* point 2 trailing block).
- Confirmed `rules/skills/verify-build.md` in DeepForagers needs no change (global skill covers it).

**Files touched:**
- `$AGENT_HOME/agents/skills/verify-build/SKILL.md` (frontmatter `description`, `## --for-adversary[=true|false]`, Step 2 note, `### Tools` cross-reference, Step 6.5)
- `plans/fixes/verify-build-adversary-prompt/DESIGN.md` (this spec in the home repo)

## Decision Log
- **2026-12-29 (Phase 2a live polish — scope update):** Switched from adding a Step 6.5 trailing block to making the existing `--for-adversary` flag default `true` for episodes, features, and tools (`--for-adversary=false` to opt out) while keeping `false` by default for single fixes so single fixes still auto-ship. Why: avoids double-reviewing and uses the single existing flag Vijay wanted defaulted on. Vijay's words: *"also there was an input variable to enable this before. can you tell me what that was. If you find it, set it to true by default. If it is not needed, the user can explicitly set it to false when he runs the verify-build"*, *"i think it is --for-adversary"*, and selected *"Default --for-adversary=true for episodes, features, and tools (opt out with --for-adversary=false); keep false for single fixes so fixes still auto-ship"*.

## 3. Track Checklists
### Track C — Process / Tooling
- [x] **Where it lives:** `$AGENT_HOME/agents/skills/verify-build/SKILL.md` (repo `$AGENT_HOME/agents`, merges into its `main` via `/ship-build` **Tool Repos** on separate OK); spec in `DeepForagers` at `plans/fixes/verify-build-adversary-prompt/DESIGN.md` (merges into the day branch).
- [x] **Who runs it:** Both Claude Code and Antigravity agents whenever `/verify-build` runs on an episode, feature, tool, or single fix.
- [x] **What it can change:** Skill workflow behavior only — defaults `--for-adversary=true` for episodes, features, and tools (pausing after Step 1 with a round-1 `/review-and-report` block; opt out via `--for-adversary=false`) and keeps `false` for single fixes. Deletes/overwrites nothing and triggers no review automatically.
- [x] **Trial:** Read the edited `## --for-adversary[=true|false]`, Step 2, `### Tools`, and Step 6.5 from the `$AGENT_HOME/agents` worktree copy and dry-run two scenarios on `atlas-clear-initial-focus` (`e5ba3654..c1a2a070` at Step 1): (1) default `/verify-build atlas-clear-initial-focus` (`--for-adversary=true`) stops after Step 1 without starting a local Step 2 reviewer, runs `times wait verify-build`, and emits one trailing round-1 `/review-and-report` block matching `review-and-report/SKILL.md` §4 (≤ 40 lines, facts only, includes `Not checked:`, no user approval inside, read-only limits); (2) opt-out `/verify-build atlas-clear-initial-focus --for-adversary=false` (and default single fix without flag) proceeds to local Step 2 review and emits no Step 1 stop or Step 6.5 trailing block.
- [x] **Undo:** Revert the single commit in `$AGENT_HOME/agents` to restore `--for-adversary` as opt-in and restore Step 6.5 *Tools* point 2.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| S1: `skills/verify-build/SKILL.md:73-74` (`### Tools`) described only the sub-agent re-check loop and review row | New | `agents@453abf3` | Verified lines 73–74 cover both `--for-adversary=true` (`/review-and-report` rounds, `By <agent> (<model>), adversary.`) and `--for-adversary=false` sub-agent path + 20/20 dry-run assertions |
| N1: `skills/verify-build/SKILL.md:71` (`What the sub-agent gets`) pointed to `## --for-adversary[=true\|false]` without excluding `/review-and-report` wrapper and `times wait` stop | New | `agents@453abf3` | Verified line 71 explicitly scopes to `--for-adversary=false` prompt fields without wrapper or `times wait` stop + 20/20 dry-run assertions |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | Builder: matched | 2026-12-29 | `agents@453abf3`; read edited `## --for-adversary[=true\|false]`, Step 2, `### Tools`, and Step 6.5 from worktree copy and dry-ran both scenarios on `atlas-clear-initial-focus` (`e5ba3654..c1a2a070`, saved in `$AGENT_HOME/scratch/antigravity/20261229-verify-build-adversary-prompt/trial-dry-run.md`). Expected vs. actual: (1) default `/verify-build` (`--for-adversary=true`) stops after Step 1 without local Step 2 review, emits 1 trailing `/review-and-report` block (11 lines ≤ 40, facts only, `Not checked:`, read-only limits, no user approval inside); (2) `--for-adversary=false` and default single fix run local Step 2 and emit 0 trailing blocks at Step 6.5 (all 20 assertions passed). |
| Local checkpoint commit (`fix(verify-build-adversary-prompt): implemented`) | | | Clean git tree in both repos before review |
| `/check-code <base-branch> plans/fixes/verify-build-adversary-prompt` | | | By a new sub-agent (`thinker`); reviewed `<sha>`, `agents@<sha>` |
| `/check-ui` | N/A — nothing shipped changed | | Skill wording change only |
