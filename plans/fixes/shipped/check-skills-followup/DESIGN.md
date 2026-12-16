# Fix Spec: Close the Review-Skill Gaps (`check-skills-followup`)

> **Status:** `Implemented`. Follow-up to [`shipped/check-skills-update`](../check-skills-update/DESIGN.md).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-16 | User: *"Ok. lets do that. 1. Yes to your recommendation"* (with the blocked-item steps in §2D and both decisions below) |
| 2a — Build & Polish | Done | 2026-12-16 | Wording edits made; 510/510 tests pass |
| 2b — Checkpoint & Review | Done | 2026-12-16 | DeepForagers `07e5f96` / `13094d9`, agents `a6f665e` + `3d3a8a2` (both local, not pushed); all 4 dry runs & `/check-code` PASS |
| Archived | Approved | 2026-12-16 | Vijay: *"archive check-skills-followup"* |

- **Track:** `Process / Tooling` (Tracks A and B `N/A`, see §3)
- **Governing standards (if Track B):** N/A — skills and process docs only.
- **Branches:** this spec goes on the day branch `20261216`. The skills live in the separate agents repo (`$AGENT_HOME/agents`), whose only branch is `main`; its changes get their own commit there.
- **Coordination:** [`micro-issues`](../../micro-issues/DESIGN.md) (`Exploring`) also plans edits to these skills, to `check-fixes`, and to `tests/standards-sync.test.ts`. This spec leaves its footer, batch and test changes alone. Whichever lands second re-reads the files first.

## 1. Problem & Root Cause
Reviewed at agents `c12338d`. The goal was: commit to a list of checks, give a status for each, and report the truth, including fixes that still fail after two attempts.

1. **`check-code` does not commit up front.** It reports "scope and results together at the end", with rows only for checks "you chose to perform". A planned check that was skipped can disappear.
2. **The two-failure rule is uneven.** `check-feature` has no limit. `check-code` tells the user before a third fix, and `check-ui` stops after two re-checks, but no review row records the attempt count, so a fresh session cannot apply the limit.
3. **"Core" is undefined.** Only a `BLOCKED` *core* item prevents `PASS`, so an awkward item can be called non-core after the fact.
4. **`BLOCKED` has no clear exit.** Re-check mode is defined only after `PASS AFTER FIXES`. In a re-check, "emit `BLOCKED`" also conflicts with "keep the verdict" when one Must-Fix is blocked and another still fails.
5. **Smaller gaps:**
   - A `/check-code` row for a skill change can name a DeepForagers commit that holds no skill text (`c192cef` did).
   - `opencode/commands/check-code.md` and `check-ui.md` list three verdicts; global `AGENTS.md` §8 does not mention `BLOCKED`.
   - `check-fixes` §5 calls `/check-ui` without `--interactive=false`, so a batch now waits for approval.
   - `check-ui` has no status for a planned test the user dropped or that does not apply.

## 2. Proposed Fix & Files Touched
Wording below is the proposed text. Keep each rule this short in the skills.

### A. `skills/check-code/SKILL.md`: commit first, no pause
- Replace the "(No interactive pause: …)" sentence with:
  > **Commit to the plan first:** after reading the spec docs and the changed-file names, and before reviewing the diff's content, print List 1 (`R#`) and the planned checks (`C#`, each tagged `[R#]` or its review area). Do not pause; continue straight into the review.
- In List 2, replace "one row for every check you chose to perform" with:
  > one row for every planned `C#` and at least one for each of the 7 review areas (none silently omitted; an area that does not apply is `N/A — <reason>`).

### B. All three skills: one rule for fixes that keep failing
- Replace `check-code`'s and `check-ui`'s current limits, and add to `check-feature`:
  > **Two-attempt limit:** if the same Must-Fix still fails after two fix attempts, stop. Do not propose a third fix as if it were known to work. Report what was tried, what was observed after each attempt, and the cause; if the cause is not known, say "cause unknown". The user decides: another attempt, defer or accept.
- `check-ui` keeps its live-site repro hand-off and `plans/fixes/ui-issues/` record.
- Re-check rows that are not `PASS` use this note, so a later session can count:
  `Reviewed <reviewed-sha>, re-check <n>/2 at <new-sha>; still failing: <items>; blocked: <items or none>`
- The count is per Must-Fix: a new Must-Fix found in a re-check starts at 0.

### C. All three skills: define "core"
> **Core** = every item in List 1, unless the plan marked it `(non-core: <reason>)` before the run. Never reclassify an item after seeing its result. The only exceptions are those this skill's verdict rules already name.

(Those are: frame timing on a throttled rig, confirmed by the comparison sample, in `check-ui` and `check-feature`; behavior deferred to `check-ui` in `check-code`.)

### D. All three skills: a way out of `BLOCKED`
- Re-check mode applies "after `PASS AFTER FIXES` or `BLOCKED`". After `BLOCKED` it covers the blocked items plus anything changed since the reviewed commit.
- **Before marking `BLOCKED`:**
  > **Before `BLOCKED`:** make one honest try to clear the blocker (e.g. find the missing file, or another way to read or observe it) without weakening the check or swapping in an easier one. If that fails, mark it `BLOCKED`, finish every other check, and hand it to the user: what could not be checked, why, what you tried, and how to check it by hand.
- Verdict order: `FAIL` / `PASS AFTER FIXES` (any open Must-Fix) → `BLOCKED` (no open Must-Fix, but a core item or Must-Fix repro unverified) → `PASS`. Blocked items are still listed under a Must-Fix verdict.
- In `check-code` and `check-feature`, the user may verify or accept a blocked item by hand; the row then reads `PASS (<user> accepted: <items>)`. Only the user's explicit words count.

### E. Smaller fixes
| File | Change |
| :--- | :--- |
| `skills/check-ui/SKILL.md` | Add `N/A` for tests the user dropped (`N/A — dropped by user`) or that do not apply (`N/A — <reason>`); never for something that failed or could not be observed |
| `skills/check-code/SKILL.md` | If the reviewed change lives in another repo (e.g. the agents repo), diff that repo too and name its commit in the row: `Reviewed <short-sha>, <repo>@<short-sha>` |
| `skills/check-fixes/SKILL.md` §5 | Call `/check-ui … --interactive=false` |
| `opencode/commands/check-code.md` (rules 1, 5), `check-ui.md` (rule 7) | Change "PASS AFTER FIXES / FAIL" to "PASS AFTER FIXES / FAIL / BLOCKED". In `check-ui.md`, also add: "Pass `--interactive=false` unless the user is present to approve the plan." |
| `$AGENT_HOME/agents/AGENTS.md` (global) §8 step 4 | Exact text below |
| DeepForagers `AGENTS.md`, Archival Gate item 2 | Exact text below, with "Vijay" for "the user" |

Exact text for both `AGENTS.md` files (everything else in those paragraphs stays, including the `/check-code` and `/check-ui` strings that `tests/standards-sync.test.ts` looks for):
- Replace "(if the same Must-Fix fails twice, tell the user before a third fix)" with "(if the same Must-Fix fails twice, stop and report what was tried, what was observed and the cause, or "cause unknown"; the user decides on a third attempt)".
- After the sentence about `PASS AFTER FIXES`, add: "`BLOCKED` is not a pass either: clear the blocker and re-check, or the user accepts the item."

**Not in scope:** `check-weekly`, the scaffold templates, and `tests/standards-sync.test.ts`. That test already rejects a `BLOCKED` row, because it requires the result to start with `PASS`.

### Decisions (2026-12-16, Vijay)
1. **Batch runs:** `check-fixes` runs `/check-ui` without waiting for approval, since the cards were already approved.
2. **Blocked items:** the agent does not retry until `PASS`. It makes one honest try, tags the item `BLOCKED` and leaves it for Vijay, who may clear or accept it. Rejected: trying until it passes, which pressures the agent to lower the bar.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
`N/A — no app UI, routing or runtime state is modified.`

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no rendering, simulation, audio or science claims are modified.`

## 4. Verification & Review Record
Reading the wording is not enough here, so the skills are also tried out:

| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | Pass (510 / 510) | 2026-12-16 | Re-verified `typecheck && test` (510/510, 79 suites) at `13094d9` |
| Dry run 1 (§2A, §2C): `/check-code` on a small past diff | Pass | 2026-12-16 | Ran on `15491df..9388f87` (`ts/voiceDock.ts`): plan (`R1–R6`, `C1–C11`) printed before `git diff` ran, no pause; List 2 covered every planned `C#`, all 7 areas, plus `C12–C13` spotted in diff; caught missing unit test Must-Fix (`PASS AFTER FIXES`) and dead `holdHintShown` / `resetTrip()` bubble Should-Fix items |
| Dry run 2 (§2B): re-check of a made-up Must-Fix failing at 2/2, in each skill | Pass | 2026-12-16 | Verified in `check-code`, `check-ui`, and `check-feature`: all three stopped at 2/2 without proposing a third fix, reported attempts, observations, and `"cause unknown"`, handed decision to user (plus live-site repro in `check-ui`), and emitted `Reviewed aaa1111, re-check 2/2 at ccc3333; still failing: M1…; blocked: none` |
| Dry run 3 (§2D): one item blocked, then one blocked plus one still failing | Pass | 2026-12-16 | 3A (`C4` blocked, 0 Must-Fix) → `BLOCKED` + user hand-off after 1 try; 3B (`C4` blocked + `M1` failing) → `PASS AFTER FIXES` with blocked item listed in report & row (precedence verified identical in `check-ui` & `check-feature`); 3C (re-check after `BLOCKED`) accepted in all 3 skills → `PASS` |
| Dry run 4 (§2E): `/check-ui --interactive=false` with one test that does not apply | Pass | 2026-12-16 | Ran live on `http://localhost:8129` (Playwright + `/usr/bin/google-chrome-stable`) for `kame-hands-free-voice` with `--interactive=false`: no pause; `T7` emitted `N/A — Track A feature; no Science Claims Table or Copy Deck`; 0 console/page/network errors (rAF sensor-only `BLOCKED` on headless SwiftShader, confirmed by comparison); valid 2nd episode `mantis_shrimp_strike` showed 3 s Kame hint at 0.8 s on desktop & mobile (`peacock_mantis_shrimp` was invalid and redirected to Atlas) |
| Review of this change names the agents commit (§2E) | Pass | 2026-12-16 | Row contains `agents@a6f665e` |
| Same core / limit / verdict wording in all three skills | Pass | 2026-12-16 | Compared by script, along with the "Before `BLOCKED`" rule; re-verified in `/check-code` |
| Live browser check | N/A — nothing shipped changed | 2026-12-16 | |
| Local checkpoint commits (DeepForagers `07e5f96`, agents `a6f665e`) | Done | 2026-12-16 | Both trees clean before review (handoff note at `13094d9`) |
| `/check-code main plans/fixes/check-skills-followup` | PASS | 2026-12-16 | Reviewed 13094d9, agents@a6f665e; Must-Fix: 0; S1 and S2 fixed, agents@3d3a8a2; deferred: none |
| `/check-ui plans/fixes/check-skills-followup main <url>` | N/A — nothing shipped changed | 2026-12-16 | Skills and process docs only |

## 5. Handoff to Antigravity
**Done (local commits, not pushed):** all edits in §2: agents `main` `a6f665e`, DeepForagers `20261216` `07e5f96`.

**Left to do**
1. Dry runs 1–4 in §4. Claude started 1 and 4 but finished neither, so run both again:
   - **Run 1** (`/check-code` on `15491df..9388f87`): the plan was printed before the diff was read; no report or verdict was written. Seen on the way: no unit test covers "hint once per episode", and the storage key `holdHintShown` in `ts/voiceDock.ts` is no longer read by the app.
   - **Run 4** (`/check-ui … --interactive=false`): it did not pause, but the final table with its `N/A` row was not written. On a second episode URL the Kame hint was not showing after 0.8 s. **Unconfirmed:** the episode id used (`peacock_mantis_shrimp`) was a guess and may be invalid. Repeat with a valid id before calling it a bug.
2. `/check-code main plans/fixes/check-skills-followup`. `main` also brings in the earlier `check-skills-update` work. Diff the agents repo too (`c12338d..a6f665e`) and name that commit in the row.
3. Fill in the rest of the §4 table, then ask Vijay about pushing and archiving.

**Caveats**
- The skills folder Claude uses points at the agents repo's working copy, so these edits are already live on this machine.
- The approved rule is **one** honest try before `BLOCKED`. A later coordinator note said two; it was not applied, because Vijay was shown one.
- Playwright's bundled Chromium is missing here. `/usr/bin/google-chrome-stable` works through `executablePath`.
