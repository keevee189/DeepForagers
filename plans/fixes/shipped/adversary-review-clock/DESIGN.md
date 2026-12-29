# Fix Spec: A clock for the adversarial review (`adversary-review-clock`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-29 | Vijay: *"Spec approved"* |
| 2a — Build & Polish | Complete | 2026-12-29 | Checkpoint in agents worktree (`agents@521aa06`). |
| 2b — Checkpoint & Review | PASS | 2026-12-29 | Commit `eacf9c2e`, `agents@c4f1893`; built by Gemini Helium (Medium); reviewed by Antigravity (Gemini Neon (High)), adversary. |
| Archived | Implemented | 2026-12-29 | `agents` `main` fast-forwarded to `c4f1893`; archived to `plans/fixes/shipped/adversary-review-clock` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-29: *"we should also include the total time spent in the adversarial review. It can be from when the prompt was printed and to the final ship-it transition. I think it can be a big time sink and it would be nice to track it"*

## 1. Problem & Root Cause
A review by the other agent goes back and forth: the user carries blocks between two chats. Nobody sees how long that takes, or which part is slow.
- `/verify-build --for-adversary` runs `times wait`, so the whole review is booked as "Waiting for you", also while an agent works.
- `/review-and-report` has no clock. The builder's fixes between rounds are noted nowhere.
- `times.mjs` finds an open run by its folder. The two sides can work in different folders, so they cannot share a run.
- If the reviewer works in the builder's folder, its `/check-code` rows can land in the builder's open `/verify-build` table.

**Real example, `test-mode-clock`, 2026-12-29:** builder done 10:55:44, archived about 11:22, so about 26 minutes. Only the reviewer's 5:12 and 1:51 are known. The other 19 minutes are fixes and waiting, and cannot be told apart.

## 2. Proposed Fix & Files Touched
One shared record for each review, found by the **slug** of the spec, whichever agent, chat or folder writes to it.

### What the user sees
At the end, and in `plans/times/<day>.md`:

| Task | Time |
| :--- | --: |
| Reviewer working (2 rounds) | 7:03 |
| Builder fixing | 7:00 |
| Builder finishing after the PASS | 2:00 |
| **Both agents in all** | **16:03** |
| Waiting for a paste or your OK | 10:13 |
| **From the first prompt to ship-it** | **26:16** |

It is compared with earlier reviews like the other big tasks (*Last time*, *Usually*, *Longest*), and is in `times stats`.

### `$AGENT_HOME/agents/tools/times.mjs`
- New clock `adversary`, a big task, with the rows `review`, `fix` and `finish`. Every call names `--for <slug>`; the run belongs to the main folder and is matched by slug. Two reviews can be open at once.
- `start adversary --for <slug>` begins with **waiting**. If one is already open for the slug, it goes on.
- `step adversary review --of <round>`: the number of rounds is the number of different `--of` values, so a question in the middle is not a new round. `step` also keeps `--agent` and `--model`, so that the table names both sides.
- `end adversary --for <slug>` ends it now. With `--unshipped` it ends at the last mark: the user stopped the review.
- **Prompt never pasted** (no `review` and no `fix`): `end` prints no table, and `save` leaves the run out.
- **A side without the clock:** its time is in the waiting. If a `fix` comes without a `review` for that round, the table says so in one line. It never guesses.
- **`/verify-build`'s own table:** the part of its waiting that lies within a review of the same slug is taken out of *Waiting for you* and shown as *Adversarial review (own table)*, not in the sum.
- As today, the clock never stops a skill, and an error is one line.

### Skills (`$AGENT_HOME/agents/skills/`)
| Skill | When | Command |
| :--- | :--- | :--- |
| `verify-build` | a round-1 block is printed, with `--for-adversary` or by default in step 6.5 | `start adversary` |
| `verify-build` | goes on from step 3 after the adversary's `PASS` | `step adversary finish`, then `wait adversary` when it stops for the user |
| `review-and-report` | the reviewer begins | `step adversary review --of <round>` |
| `review-and-report` | the builder begins to answer | `step adversary fix` (`finish` if the verdict is `PASS`) |
| `review-and-report` | right before a block, or a question to the user | `wait adversary` (`start` if this is the first block) |
| `review-and-report` | the user ends the review without shipping | `end adversary --unshipped` |
| `ship-build` | the first thing it does after the user's OK | `end adversary`, and shows the table in its report |

- `review-and-report`: the slug is the folder name in the block's `Spec:` line, and `--repo` is the repo of that spec. The block itself does not change.
- `review-and-report`: the reviewer starts the clocks of `/check-code` and `/check-ui` with `--own`, so that they never land in the builder's table.

### Not in this spec
`/check-feature` reports (they have a clock), reviews by a sub-agent of the same agent (they have rows), bug runs and micro batches.

## 3. Track Checklists
### Track C — Process / Tooling
- [x] **Where it lives:** `$AGENT_HOME/agents` (`tools/times.mjs`, `tools/times.test.mjs`, `skills/verify-build/SKILL.md`, `skills/review-and-report/SKILL.md`, `skills/ship-build/SKILL.md`), into its `main` on a separate OK. This spec in DeepForagers, into the day branch.
- [x] **Who runs it:** Claude and Antigravity, from the three skills. The user types nothing extra.
- [x] **What it can change:** only its own files in `.reports/times/` (outside git), and `plans/times/<day>.md` through `/wrap-daily`, as today. It deletes nothing.
- [x] **Trial:** in a throwaway clone of DeepForagers, with `TIMES_NOW` for each call:
  1. **The real review of today.** `test-mode-clock`: start 10:55:44 · review 1 11:00:24 · wait 11:05:36 · fix 11:08:00 · wait 11:15:00 · review 2 11:16:12 · wait 11:18:03 · finish 11:18:30 · wait 11:20:30 · end 11:22:00. The reviewer's times are real; those of the builder are assumed. Builder's calls from the main folder as Antigravity, reviewer's from a worktree as Claude. Expected: the table above, to the second.
  2. **Prompt never pasted:** start, then end. Expected: no table, and nothing in `save`.
  3. **Overnight:** as 1, with 9 hours before review 2. Expected: *Both agents in all* is still 16:03; only the waiting and the last line grow.
  4. **Two reviews at once,** with different slugs. Expected: no mark lands in the other one.
  5. **`--for-adversary`** with an open `/verify-build` run, and the reviewer's `/check-code --own` in the same folder. Expected: the builder's table has no `check-code` rows from the reviewer, and shows the review as *Adversarial review (own table)*, outside the sum.
  6. **Reviewer without a clock:** start, fix, wait, end. Expected: the table with the line that a review time is missing.
  7. `save 20261229` after 1, then the clone's own unit tests. Expected: one row for the review, all tests pass.
- [x] **Undo:** `git revert` of the commit in `$AGENT_HOME/agents`. Files already saved can stay.

## Decision Log
| Date | Decision | Why, and what was rejected |
| :--- | :--- | :--- |
| 2026-12-29 | From the first prompt to the start of `/ship-build` | Vijay's words |
| 2026-12-29 | One total, split into reviewer, builder and waiting | A bare total also counts the hours in which nobody works, and does not say what to fix |
| 2026-12-29 | Found by slug, not by folder | The two sides work in different chats and folders. Rejected: times inside the pasted block, because a forgotten or changed line would break them |
| 2026-12-29 | A spec of its own, after `verify-build-adversary-prompt` | That one is approved and being built; both change step 6.5 of `/verify-build` |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| M1: `stats()` attributed `adversary` rows to run starter instead of step agent | New | `agents@c4f1893` | `times.test.mjs` (29/29 pass), Trial 1 `stats` |
| M2: `adversaryOverlap()` included `unfinished: true` never-pasted runs | New | `agents@c4f1893` | `times.test.mjs` (29/29 pass), throwaway clone probes |
| M3: `missingReview()` missed multi-round/fix-before-review gaps & `SKILL.md` omitted `--of` | New | `agents@c4f1893` | `times.test.mjs` (29/29 pass), Trial 6 + multi-round probe |
| S1: `save()` dropped second agent on `adversary` rows | New | `agents@c4f1893` | `times.test.mjs` (29/29 pass), Trial 7 `plans/times/20261229.md` |
| S2: Missing tests for `adversary` history columns & missing `--for` CLI error | New | `agents@c4f1893` | `times.test.mjs` (29/29 pass) |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test $AGENT_HOME/agents/tools/times.test.mjs`, and the home repo's `npm test` | PASS | 2026-12-29 | `times.test.mjs`: 29/29 pass at `agents@c4f1893`; DeepForagers `npm test`: 863/863 pass (no app code changed) |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | PASS | 2026-12-29 | By Antigravity (Gemini Neon (High)), adversary, at eacf9c2e, agents@c4f1893 in throwaway clone. All 7 cases matched: (1) 7:03 / 7:00 / 2:00 / 16:03 / 10:13 / 26:16; (2) empty end & save; (3) 16:03 / 9:10:13 / 9:26:16; (4) isolated slugs; (5) no check-code rows, Adversarial review (own table) 10:00, Waiting 0:00; (6) missing-review note; (7) save wrote 1 row with both sides, clone npm test 863/863 pass. |
| Local checkpoint commit (`fix(adversary-review-clock): implemented`) | Complete | 2026-12-29 | `eacf9c2e`, `agents@521aa06`; fixes at `agents@c4f1893` |
| `/check-code main` | PASS | 2026-12-29 | By Antigravity (Gemini Neon (High)), adversary. Reviewed eacf9c2e, agents@521aa06, fixes verified at agents@c4f1893; standards read: 0 of 7, not x-ray-spec, canvas-callouts-spec, episode-pacing-and-continuity-spec, episode-platform-and-ux-spec, high-speed-replay-spec, dimensional-rendering-spec, episode-soundscape-spec; fixed: M1, M2, M3, S1, S2; listed: none |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-29 | Skills and an agent script only |
