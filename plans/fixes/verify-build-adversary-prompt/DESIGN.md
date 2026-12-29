# Fix Spec: Always include the adversarial review prompt in `/verify-build` output (`verify-build-adversary-prompt`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-29 | Vijay: *"pls build a quick tool spec for the change to the verify-build to have this output enabled by deafult."* — *"Spec approved"* → `Implementation Ready` + commit `spec(verify-build-adversary-prompt): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(verify-build-adversary-prompt): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-29 (during `atlas-clear-initial-focus` `/verify-build` handoff): *"you should always provide the prompt for adversarial review as part of the verify-build output"*

## 1. Problem & Root Cause
In `$AGENT_HOME/agents/skills/verify-build/SKILL.md` Step 6.5:
- **Tools (`Track: Process / Tooling`)** already always print a ready-to-paste round-1 `/review-and-report` block at the end of `/verify-build` (unless `--for-adversary` was used).
- **Episodes and features** do **not** print that block by default; the user only gets it when starting `/verify-build --for-adversary` (which also skips the builder's automatic review) or by asking for it separately afterwards.

As a result, after a normal `/verify-build` `2b PASS`, the user has to make an extra turn to request the handoff prompt before starting an adversarial review in the other agent.

## 2. Proposed Fix & Files Touched
Update `$AGENT_HOME/agents/skills/verify-build/SKILL.md` Step 6.5 (**Episodes and features** bullet):
- Always print a ready-to-paste round-1 `/review-and-report` code block (`$AGENT_HOME/agents/skills/review-and-report/SKILL.md` §4) **by default** at the end of the `2b PASS` reply — **except** when the build already went through `--for-adversary` (already printed at Step 1).
- The block asks for `/check-code <base-branch> <feature-folder> --review-only` (and `/check-ui --review-only` on a free random port when shipped files changed), works standalone without the builder's conversation, and contains:
  - the spec path and worktree path;
  - base branch, merge-base, head commit, and code checkpoint commit for each repo;
  - report path (e.g. `.reports/<slug>/results.md`) if `/check-ui` ran;
  - any open listed findings (`N#`, deferred `S#`) without asking for a `PASS` or hinting what to find;
  - `Not checked:` (never omitted, e.g. deferred browser smoke suite) and exact test command + counts + commit;
  - limits (read-only: no edits, merges, pushes, archiving, or fixed ports).
- Keep the existing `Tools` bullet and `--for-adversary` section unchanged (clarify that `Tools` still notes *"only if you find the change complicated"* while `Episodes and features` always emits the block).
- Add one matching sentence in the DeepForagers addendum only if needed (none required if the global skill covers it — confirm during implementation).

**Files touched:**
- `$AGENT_HOME/agents/skills/verify-build/SKILL.md` (Step 6.5 **Episodes and features** bullet; brief cross-reference check with `--for-adversary`)
- `plans/fixes/verify-build-adversary-prompt/DESIGN.md` (this spec in the home repo)

## 3. Track Checklists
### Track C — Process / Tooling
- [x] **Where it lives:** `$AGENT_HOME/agents/skills/verify-build/SKILL.md` (repo `$AGENT_HOME/agents`, merges into its `main` via `/ship-build` **Tool Repos** on separate OK); spec in `DeepForagers` at `plans/fixes/verify-build-adversary-prompt/DESIGN.md` (merges into the day branch).
- [x] **Who runs it:** Both Claude Code and Antigravity agents whenever `/verify-build` finishes at `2b PASS` for an episode or feature (and tools, as already defined).
- [x] **What it can change:** Read-only skill output only — adds a copy-paste code block to the final `2b PASS` reply. Deletes/overwrites nothing and does not trigger any review automatically.
- [x] **Trial:** Read the edited Step 6.5 from the `$AGENT_HOME/agents` worktree copy and dry-run its handoff output once on the `atlas-clear-initial-focus` `2b PASS` state (`e5ba3654..c5f76696`); verify the emitted block matches `review-and-report/SKILL.md` §4 (one trailing code block, ≤ 40 lines, facts only, includes `Not checked:`, no user approval inside the block, no edits/merges/pushes/archiving).
- [x] **Undo:** Revert the single commit in `$AGENT_HOME/agents` and remove the `Episodes and features` default-block wording.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(verify-build-adversary-prompt): implemented`) | | | Clean git tree in both repos before review |
| `/check-code <base-branch> plans/fixes/verify-build-adversary-prompt` | | | By a new sub-agent (`thinker`); reviewed `<sha>`, `agents@<sha>` |
| `/check-ui` | N/A — nothing shipped changed | | Skill wording change only |
