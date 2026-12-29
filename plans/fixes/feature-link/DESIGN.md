# Fix Spec: A link to the feature that is being built (`feature-link`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-26 | Vijay: *"Spec approved"* |
| 2a — Build & Polish | Ready for review | 2026-12-29 | `live.mjs show`/`hide`, tests, 3 skill docs, `AGENTS.md` updated; trial matched at `agents@51b0375` |
| 2b — Checkpoint & Review | Awaiting adversary review | 2026-12-29 | Commit (`fix(feature-link): implemented`): `ced98e91`, `agents@51b0375` |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-26: *"when we now start a server on a random port during the build, verify-build cycle, can we print the port where the feature is on. so that after build, i can go there to play with the feature"*

## 1. Problem & Root Cause
After a build, `/build` gives Vijay a command to start his own server from the build's folder. The agent only starts one if he asks. Since `always-on-8124`, builds run on random ports, so he can't guess the link either.

## 2. Proposed Fix & Files Touched

### 2.1 What Vijay sees
- **At the end of `/build`,** on a line of its own: **Try it here: `http://localhost:<port>`**
- **The same link until the feature is archived.** `/verify-build` prints it again before it asks about findings, and at the end.
- **After each round of fixes** it shows the newest version. Vijay reloads the page.
- **When the feature is archived,** this server stops, and the report names `8124` as today.

For features, episodes, and bug fixes that stop for Vijay to look. Not for tools, and not for a bug fix that runs through without a stop.

### 2.2 How it works
Two new commands in `tools/live.mjs`:
- **`live.mjs show --repo <the build's worktree>`** starts the feature from its own folder on a free random port, waits until it answers, and prints the link. Called again, it restarts the server on the **same port**, so that changes to the server's own code show too. Is the port taken by something else meanwhile, it takes a new one and says so.
- **`live.mjs hide --repo <worktree>`** stops it.

It does not build: the skills have just done that. It starts the server with `live_serve` from `rules/skills/check-daily.md`. A project without that line: the command to start it, as today. It stops only a server that it started itself, and never touches the fixed ports.

### 2.3 Files
**agents repo**
- `tools/live.mjs` with tests: 2.2
- `skills/build/SKILL.md`, the handoff: `show`, and the link in place of the command
- `skills/verify-build/SKILL.md`: `show` after each round of fixes, the link before the questions and at the end
- `skills/ship-build/SKILL.md`, *Safe Branch Cleanup*: `hide` before the worktree is removed

**DeepForagers**
- `AGENTS.md`, *Local Servers*: one line

**Build after** `coffee-tests`: both change `skills/verify-build/SKILL.md`.
**Out of scope:** `/check-ui` keeps starting a server of its own, so that nothing Vijay does gets in its way. Opening the link on the phone.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [ ] **Where it lives:** agents repo, branch `<YYYYMMDD>-feature-link`, into its `main` on a separate OK that names the repo; DeepForagers, the same name, into the day branch.
- [ ] **Who runs it:** Claude and Antigravity, through the three skills.
- [ ] **What it can change:** a small note for each feature in `$AGENT_HOME/scratch/live/`, with its port, and only the server that it started for that feature. Never a branch.
- [ ] **Trial:** §4.
- [ ] **Undo:** `hide` for each running feature, then `git revert` the commits in the agents repo and in DeepForagers.

## 4. Trial
With a throwaway worktree of DeepForagers.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `show` after a build | prints the link, and the page there has the change |
| 2 | Change, build, `show` again | the same link, with the new version |
| 3 | A change in the server's own code, build, `show` | the new server answers on the same link |
| 4 | The terminal that started it is closed | it still answers |
| 5 | Something else has taken the port | a new link, and it says so; the other program goes on |
| 6 | Two features at the same time | two links, each with its own feature |
| 7 | `hide`, then `hide` again | stopped; the second time *nothing to stop* |
| 8 | `8123` and `8124` | never touched, by a look at the process ids before and after |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test`; the tests of the agents repo | | | |
| Trial (§4) | Builder: matched | 2026-12-29 | `node /data/agent-home/scratch/antigravity/20261229-feature-link/trial.mjs` at `agents@51b0375` (squashed from identical `6a7ebf2`) on 2 throwaway DeepForagers worktrees — all 8 cases matched (1: `34521` `TRIAL_V1`; 2: same port `TRIAL_V2`; 3: same port `NEW_SERVER_CODE`; 4: still answered after CLI exit; 5: moved `34521 -> 36077`, foreign untouched; 6: `wt1=36077` & `wt2=46801`; 7: `Stopped:` then `Nothing to stop.`; 8: `8124`/`8129` unchanged, `8123` unused) |
| Local checkpoint commit (`fix(feature-link): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/feature-link` | | | |
| `/check-ui` | | | `N/A — nothing shipped changed` |

## 6. Decision Log
- 2026-12-26 · Ideation · The agent starts the feature and prints its link after the build; the link stays the same until archiving · rejected: a command for Vijay to start it himself, as today · Vijay: *"yes pleae"*, asked whether to write this spec
- 2026-12-26 · Sign-off · Spec approved · Vijay: *"Spec approved"*
