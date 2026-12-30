# Fix Spec: A wrapped day takes no more work (`wrapped-days-closed`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-29 | Vijay: *"Spec approved"* |
| 2a — Build & Polish | Complete | 2026-12-29 | Implemented in `agents@e3c753c` (fixes at `agents@29305c5`); built by Gemini Helium (Medium) |
| 2b — Checkpoint & Review | PASS | 2026-12-29 | Built by Gemini Helium (Medium). Commit (`fix(wrapped-days-closed): implemented`): `92e1757d`, `agents@e3c753c` (fixes `agents@29305c5`) |
| Archived | Implemented | 2026-12-29 | Merged into `agents` `main` (`29305c5`) and archived to `plans/fixes/shipped/wrapped-days-closed/` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-29: *"when we do the wrap-daily, we should freeze the daily and daily-feature branches from taking any more commits. that way steps 5 and 6 would have failed and i could have corrected 5 immediately"*

## 1. Problem & Root Cause
On 2026-12-29 the day was wrapped at 20:34, and `20261230` was made. A chat that still thought it was the 29th then gave out build commands with the old day in them:
- `small-panel-above-animals` was built from `20261229-feature` and merged into it at 21:06, after the wrap.
- `splash-one-at-a-time` was built from there too, by 21:12.
- Both had to be moved to `20261230-feature` by hand. Nothing was lost.

Three causes:
1. **Build commands name the day.** They go stale at the wrap.
2. **`worktree.mjs add … --from <old day>-feature` accepts an old day.** It only checks that the branch is not behind its own day.
3. **Nothing stops a commit or a merge into a wrapped day.**

## 2. Proposed Fix & Files Touched
**A day is closed when a newer day branch is there and all of it is in `main`.** This is worked out each time from the branches. There is no list and no switch, so there is nothing to freeze, to forget or to unfreeze.

### 1. A build does not start from an old day
`worktree.mjs add` refuses a new branch if its base, or the date in its name, is older than the newest day branch, wrapped or not: *"20261229 is over. Today is 20261230: use 20261230-feature."* Nothing is made. A branch that is there already still opens, so a build from before the wrap can go on.

### 2. Git refuses commits and merges into a closed day
- A small git hook (`reference-transaction`) refuses every new commit, merge or new start of `<day>` and `<day>-feature` for a closed day, whoever does it, with the same message.
- Still allowed: reading, building on another branch, and deleting the old branch (`daily tidy`).
- The hook lives in the `agents` repo. `daily.mjs new` links it into the project's `.git/hooks`. If another hook of that name is there, it changes nothing and says so in one line.
- The wrap needs no new step: the day closes by itself at the moment `daily new --next` has made the next one. After a *no*, or without a next day, it stays open.
- No agent may switch the hook off or go around it. If it is ever wrong, the agent stops and tells the user.

### 3. Build commands name no day
- Skills and chats give out `/build <slug>`, and no day branch in the text. `/build` finds today's branch itself, as it does already.
- If a pasted command names an older day, `/build` says so in one line and takes today's. It does not ask.
- A spec that says *"after X is on `20261229-feature`"* means: after X is merged, on whatever day.

### 4. Work that began before the wrap
- **A build:** `/ship-build` always ships into the newest day (or its collecting branch), also if the build was cut from an older one. It brings that branch in first and tests, as it does today when the target has moved.
- **A bug run that is still open:** if its collecting branch is closed, `bug-run.mjs do merge` takes the newest one as its target. Its own check (*"has moved since tests"*) then asks for the merge and the tests again.

### Emergencies
A fix that cannot wait goes into the new day, never into the old one. Vijay, 2026-12-29: *"we can always roll those changes into next day"*.

### Files (`$AGENT_HOME/agents`)
- `tools/worktree.mjs`, `tools/daily.mjs`, `tools/bug-run.mjs`, and their tests; `tools/hooks/reference-transaction` (new)
- `skills/build/SKILL.md`, `skills/ship-build/SKILL.md`, `skills/ideate/SKILL.md` (Next Steps), `skills/wrap-daily/SKILL.md` (one line in the report: *"20261229 is closed"*)
- `AGENTS.md`, §6: one sentence

### Not in this spec
Branch protection on GitHub, and a fix that goes straight into `main` without a wrap.

## 3. Track Checklists
### Track C — Process / Tooling
- [x] **Where it lives:** the files above, into the `main` of `$AGENT_HOME/agents` on a separate OK. This spec in DeepForagers, into the day branch.
- [x] **Who runs it:** Claude, Antigravity and opencode, under both system users. It works by itself.
- [x] **What it can change:** one link in the project's `.git/hooks`. It only refuses; it never moves or deletes a branch.
- [x] **Trial:** in a throwaway clone of DeepForagers with `main` and the 29th at `6e664c01`, and the 30th on top:
  1. `worktree.mjs add 20261230-x --from 20261229-feature`, and `add 20261229-x`. Expected: both refused, nothing made.
  2. A commit and a merge into `20261229` and `20261229-feature`. Expected: refused, both branches unchanged, no half-finished merge left.
  3. The same into `20261230` and `20261230-feature`. Expected: they work.
  4. The 29th not yet in `main`, with a 30th made by `--from-yesterday`. Expected: commits into the 29th work, new builds from it are refused.
  5. A whole `/wrap-daily` by its script commands, then `new --next`, `collect` and `tidy`. Expected: nothing is refused, and the old day is closed right after.
  6. Making `20261229-feature` again from GitHub's copy after `tidy`. Expected: refused.
  7. A build cut before the wrap and shipped after it, and a bug run open across the wrap. Expected: both end in `20261230-feature`.
  8. `git fetch`, `git push` to a throwaway remote, and ten ordinary commits. Expected: they work, with no wait that one can notice.
  9. The clone's own unit tests pass.
- [x] **Undo:** the user removes the link in `.git/hooks`; `git revert` of the commit in `$AGENT_HOME/agents`.

**Tried before the spec** (Claude, 2026-12-29, throwaway repo): a hook with a fixed list of names refused commits, merges and re-making of the listed branches, left the others alone, and still allowed deleting. A new branch cut from a frozen one was allowed, which is why part 1 is needed. **Not tried:** the rule without a list, as described here.

## Decision Log
| Date | Decision | Why, and what was rejected |
| :--- | :--- | :--- |
| 2026-12-29 | Wrapped days take no more commits | Vijay's words |
| 2026-12-29 | No unfreeze, and no `/reopen-daily` | Vijay: *"so may be we would not need to unfreeze at all"*. Late changes go into the next day |
| 2026-12-29 | A check at the start of a build as well | The freeze alone fails only at the merge, after the whole build |
| 2026-12-29 | Worked out from the branches, no list | Rejected: a list that `/wrap-daily` writes. It can be forgotten or go out of date |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| The tests of the changed tools in `$AGENT_HOME/agents/tools`, and the home repo's `npm test` | PASS (541/541 tool tests; 871/871 DeepForagers tests) | 2026-12-29 | Full run: `cd $AGENT_HOME/agents-wt && node --test tools/*.test.mjs` (541/541 at `agents@29305c5`); DeepForagers `npm run typecheck && npm run build && npm test` (871/871 at `6262cb65`) |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | PASS | 2026-12-29 | Reviewer (Antigravity, Gemini Neon (Medium)) independently repeated Cases 1–9 on `agents@e3c753c` in throwaway DeepForagers clones (`6e664c01`): all 9 matched; round-2 diff at `agents@29305c5` verified via 5 new unit tests. |
| Local checkpoint commit (`fix(wrapped-days-closed): implemented`) | Complete | 2026-12-29 | `92e1757d`, `agents@e3c753c` (fixes `agents@29305c5`; clean git tree in both repos) |
| `/check-code 20261230` | PASS | 2026-12-29 | By Antigravity (Gemini Neon (Medium)), adversary. Reviewed `6262cb65`, `agents@e3c753c`, fixes verified at `agents@29305c5`; fixed: M1, S1, S2; listed: none (N1 withdrawn) |
| `/check-ui` | N/A — nothing shipped changed | | Skills and agent scripts only |
