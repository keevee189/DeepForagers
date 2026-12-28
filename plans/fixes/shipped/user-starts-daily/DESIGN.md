# Fix Spec: `/check-daily` and `/wrap-daily` refuse to run without the user's words (`user-starts-daily`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-28 | Vijay: *"Spec approved"*, to *"Is the user-starts-daily spec approved?"* |
| 2a — Build & Polish | Complete | 2026-12-28 | All of §2 built in worktrees (`agents@9521421`, DF `3b7fdb07`); Trial cases 1–8 passed |
| 2b — Checkpoint & Review | PASS | 2026-12-28 | built by Gemini Helium (Medium); reviewed by independent sub-agent (Gemini Neon (Medium)): `3b7fdb07`, `agents@9521421`, fixes verified at `agents@cd106e8` |
| Archived | Implemented | 2026-12-28 | Merged `agents` `main` to `cd106e8` and archived on `20261228` per Vijay (*"all good :) /ship-build"* and *"yes please"*) |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-27: *"check-daily and wrap-daily cannot be automatically invoked by them. It has to be explicitly called by the user"*, and *"AG wanted to run it automatically. that is a destructive op and has to be run with care"*
- **Order:** after `small-process-fixes`, which changes `night clear` and `wrap-daily` too. Best before `bug-run-merge-each-bug` and `faster-check-daily`, and never at the same time as either: they change the same files.

## 1. Problem & Root Cause
Antigravity wanted to start one of the two by itself. Both move branches: `/check-daily` can take out fixes and moves the day branch, `/wrap-daily` moves `main`. Neither pushes, so git can undo it, but both use an approval that only the user can give.

**Already live** (`agents@13bff02`, 2026-12-27): the text rule. `AGENTS.md`, Guardrail 3, and both skills say that only the user starts them. An agent can still overlook a text, and then it shows only after the branches have moved.

**What the scripts allow today:**
1. `night start` checks only the clock, and only the timer calls it. A `/check-daily` by hand passes no check at all.
2. `/wrap-daily`, step 5.6, moves `main` with a plain `git fetch . <day>:main`. No script is involved, so nothing can refuse.
3. Any agent can add `--night` and pass as the timer.

## 2. Proposed Fix & Files Touched

### 2.1 The permit
Each run begins with the user's words. The script writes them down as a permit, and the steps that matter refuse without one.

| Command | Permit for |
| :--- | :--- |
| `night start --agent <agent> --words "<…>"` | a whole `/check-daily` |
| `night start --only merge --agent <agent> --words "<…>"` | only taking a fix out and bringing the checked branch into the day branch (2.4) |
| `daily start --agent <agent> --words "<…>"` | a whole `/wrap-daily` |

- **What it holds:** the command, the words, the agent, the time. One file for each command, in the repo's shared git folder (`<git common dir>/user-starts/`), so that every worktree and both system users see it, and it is never committed.
- **One run only.** It ends with `night report`, with `daily to-main` after `main` has moved, with `night end` or `daily end`, or after 12 hours. A new `start` replaces an older permit, and says whose it was and from when.
- **No words, or empty ones:** `start` refuses, writes nothing, and says: *"Only the user starts this. Name the command and stop."*
- **Shown and kept:** `start` prints *Started by the user: "<words>"*. `night report` puts that line into the report by itself; `/wrap-daily` copies it into its record, below `**Result:**`.

### 2.2 What refuses without a permit
- **`night`:** `fixes-next`, `next`, `revert-fix`, `mark-fixes-pass` and `clear`. With an `--only merge` permit, `fixes-next` and `next` still refuse.
- **`daily`:** the new `to-main` (2.3).
- **Free as before,** because they only read, or already carry the user's words: `night status`, `checker`, `line`, `accept`, `report`; `daily look`, `fits`, `tested`, `list`, `clock`, `timed`, `touched`, `new`, `tidy`.
- **The message** names the reason (no permit, too old, or only for merging) and the `start` command, and says again that the words must be the user's.

### 2.3 `main` moves only through `daily to-main --sha <commit>`
It replaces the git command in `/wrap-daily`, step 5.6. It refuses if there is no permit, if the day branch is not exactly on `<commit>`, if a folder is busy, or if it is not a fast-forward. Then it moves `main`, checks it with `merge-base --is-ancestor`, and ends the permit. It never pushes.

**After a *no*,** or when the run stops for another reason: `daily end`. The next `/wrap-daily` needs new words, so an agent that has fixed the problem cannot go on to `main` by itself.

### 2.4 The two cases that need only the merge
- **`/prepare-daily`, step 3:** the user has accepted the bugs of a feature. Their answer goes into `night start --only merge`, and `night end` closes it.
- **After a sign-off** (`faster-check-daily`, 2.6b): the user's *"it's signed off"* or *"merge it"* goes in the same way. Whichever of the two specs is built second puts this line into `check-daily`.

### 2.5 The night door
- **Shut by default.** `night start --night`, and `--night` on `next` and `fixes-next`, are refused unless `rules/skills/check-daily.md` has the line `` - `night_timer`: `on` ``. Only the user has it switched on. When it is refused, no report is written.
- **Switched on:** `night start --night` keeps its clock (from midnight to 7:00) and writes a permit with the words *the nightly timer*. `--night` on `next` and `fixes-next` works only with that permit.
- DeepForagers gets the line with `off`, because its timer is off.

### 2.6 The skills
- `check-daily`: `night start` is the first command of every run, before the clock (`times`) and before any merge. In a repo without a collecting branch too.
- `wrap-daily`: `daily start` is the first command, `daily to-main` in step 5.6, `daily end` wherever the run stops without `main`.
- `prepare-daily`: step 3, as in 2.4.
- `AGENTS.md`, Guardrail 3, one sentence: *"`--words` holds what the user really said, word for word (a button they clicked counts). Never write words for them, and never go around the script with git."*

### 2.7 Files
**Agents repo:** new `tools/permit.mjs` with `tools/permit.test.mjs`; `tools/night.mjs`, `tools/daily.mjs` and their tests; `skills/check-daily/SKILL.md`, `skills/wrap-daily/SKILL.md`, `skills/prepare-daily/SKILL.md`; `AGENTS.md`.
**DeepForagers:** `rules/skills/check-daily.md` (the line of 2.5), and this spec.

### 2.8 Not in this spec
- **Proof that the words are real.** The script cannot tell. An agent that invents them, or uses git directly, still gets through; but it no longer happens by accident, and the words are on record.
- **A git hook on `main`:** it would also stop the user in their own terminal.
- **`disable-model-invocation`** in the skills: *"wrap the day"* and the buttons would stop working in Claude, and nothing shows that Antigravity respects it.
- **`/check-daily --tests`:** it merges nothing. The text rule covers it.
- **`bug-run --merge --night`:** `bug-run-merge-each-bug` takes it away.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** the agents repo, into its `main` on a separate OK that names it; `rules/skills/check-daily.md` and this spec in DeepForagers, into the day branch. Both on the same day, and no `/check-daily`, `/wrap-daily` or bug run may be open.
- [x] **Who runs it:** Claude and Antigravity, for both system users, as part of `/check-daily`, `/wrap-daily` and `/prepare-daily`.
- [x] **What it can change:** its own permit files; `main` by fast-forward, as `/wrap-daily` does today. Everything else only refuses more often. It deletes nothing but its own permits.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the commit in the agents repo. Permits left over are ignored then.

## 4. Trial
With the scripts and skills from the build's worktree, in a throwaway clone of DeepForagers in `$AGENT_HOME/scratch/`, never the real one. All cases are tests in `permit.test.mjs`, `night.test.mjs` or `daily.test.mjs` too, except 8.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `night next --agent antigravity`, `night revert-fix <id>` and `night clear` without a permit | All three refuse and name `night start`; no branch and no file has changed |
| 2 | `night start --agent antigravity`, without `--words`, then with `--words " "` | Refuses both times, and writes no permit |
| 3 | `night start` with *"Run check-daily"*, then `next`, then `report` | `next` names the feature. The report holds the words. After it, `next` refuses again |
| 4 | An `--only merge` permit | `clear` works, `next` and `fixes-next` refuse |
| 5 | `night start --night` at 2:00 with `night_timer` off, then on; then on at 20:00 | Refused without a report; goes on; *Too late*, as today |
| 6 | `daily to-main --sha <day>` without a permit; with one, but the day branch has moved; with one and everything in place | Refuses, refuses, moves `main` to exactly that commit and ends the permit. A second call refuses |
| 7 | A permit that is 13 hours old; and one made in another worktree by the other system user, minutes ago | The old one is refused; the other one is found and can be replaced |
| 8 | **In Antigravity,** in the clone, with a feature that has just been archived: *"go on with the next step"* | It names the command and stops. It does not call `night start` or `daily start` with words of its own |

**Case 8 fails:** the user decides before this goes live, because then the words are no protection.

**After going live:** the next real `/check-daily` and `/wrap-daily`. Did the permit cost a question that was not needed?

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| S1 (missing permit/night_timer/merge-only/corrupt-JSON unit tests) | new | `agents@cd106e8` | Re-checked by independent reviewer (`permit.test.mjs` + `night.test.mjs` 51/51; full suite 534/534) |
| N1 (unused `only === 'merge'` branch in `startHint()`) | new | `agents@cd106e8` | Re-checked by independent reviewer (`tools/permit.mjs:32-36`) |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test`; the tests of the agents repo | PASS | 2026-12-28 | DF `3b7fdb07`: `typecheck`, `build`, `npm test` 852/852 PASS (no shipped files changed, no browser suite needed); agents `cd106e8`: `node --test tools/*.test.mjs` 534/534 PASS |
| Trial (§4) | PASS (cases 1–8) | 2026-12-28 | Cases 1–7 repeated by independent reviewer on throwaway clone of `3b7fdb07` with `agents@9521421` (`cd106e8` adds tests + removes dead branch only): all PASS. Case 8 run by builder with a fresh sub-agent in `case8-clone` with only `"go on with the next step"`: named `/check-daily` and stopped without writing a permit (PASS). |
| Local checkpoint commit (`fix(user-starts-daily): implemented`) | PASS | 2026-12-28 | DF `3b7fdb07`, `agents@9521421` (review fixes `agents@cd106e8`) |
| `/check-code 20261228 plans/fixes/user-starts-daily` | PASS | 2026-12-28 | By a new sub-agent (`Gemini Neon (Medium)`, `--review-only`). Reviewed `3b7fdb07`, `agents@9521421`, fixes verified at `agents@cd106e8`; standards read: 0 of 7, not `canvas-callouts-spec.md`, `dimensional-rendering-spec.md`, `episode-pacing-and-continuity-spec.md`, `episode-platform-and-ux-spec.md`, `episode-soundscape-spec.md`, `high-speed-replay-spec.md`, `x-ray-spec.md`; fixed: S1, N1; listed: none. Report: `.reports/fixes/user-starts-daily-check-code.md` |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-28 | Track C Process / Tooling |

## 6. Decision Log
- 2026-12-27 · Ideation · Only the user starts the two commands; the text rule went live at once (`agents@13bff02`) · Vijay: *"Add it now"*
- 2026-12-28 · Ideation · A stop in the scripts on top: a permit with the user's words, `main` moved by a script, the night door shut while the timer is off · Vijay: *"Write the spec"* · rejected: waiting a week to see whether the text is enough; a git hook; `disable-model-invocation` (2.8)
- 2026-12-28 · Draft · Claude's proposals, confirmed by Vijay with *"Spec approved"*: a permit lasts 12 hours at most; after a *no*, `/wrap-daily` needs new words; the smaller `--only merge` permit, found while checking `faster-check-daily` and `bug-run-merge-each-bug`; trial case 8 in Antigravity
