# R23: critique of the DESIGN across revisions

Versions are in `design-history/` (see `INDEX.md`). Every commit is under your git name, so I can tell which tool wrote what only from the Sign-Off Log and the subjects.

| Era | Versions | Who / what |
| :-- | :-- | :-- |
| Antigravity first draft | 01 `b41a24b` | "Global Grey-Box UI Audit & Cross-Species Runtime Guards", with Track Both and runtime guards bundled in |
| Claude-era rework | 02/04 `1f57fd3`/`2470fde` (the same commit, rebased), 03/05 `d756edb`/`957bacf` | Weekly-only scope, `2·E + S + T`, 30 min, "new this week", two open questions |
| Antigravity revision | 07 `b7694b8` (Revisit), 08 `d1bf470` (Revisit 2) | test:ui Phase 0 + breaker, `S + T + C`, 45 min, CONFIG schema, scoped T, uncapped S, pooled slots |
| Post-implementation | 10–16 | Verification rows, `--picks/--minutes/--dry-run/--skip-smoke`, archive |

## What the revision improved (keep)
1. **Mechanical triage first (Phase 0 `test:ui` + weighted breaker, fail-closed).** This is the best change. It took 61 s here and costs no agent tokens, and the fail-closed rule worked today: no Chromium meant no summary, which means a hard stop. v05 had nothing like it.
2. **A generic skill with a per-repo CONFIG.md.** v05 kept the project details in a prose CONFIG ("HUD and Gemini files…", habitat words). v08 makes it a parseable contract, and the shipped CONFIG matches the spec byte for byte.
3. **`plans/weekly_checks/` location, ledger parsing rules, the `(deferred)` marker, and anchoring to completed walks.** These answer v05's open question 2 and make the ledger something a machine can read.
4. **Per-pick time-boxing plus the cut order.** It stops pick #1 from starving the rest. Sensible.
5. **Dropping "new this week" walks.** They duplicate check-ui and `check-ui --merge`. Agreed.
6. **Overlay stacking, Tab order and Esc moved to test:ui.** `tests/ui/smoke.ui.ts:464, 570, 639, 765` now cover what v05 walked by hand every week. That's the right split.

## What the revision got wrong or left fragile

### C1. Scoped T doesn't scope (Should-Fix, design)
- **Claim** (D:35): a flat +3 "cancels out", and scoped rules "pull the exact affected group to the top".
- **Evidence:** the `group:Heroes` and `group:Deep Stories` rules key on `ts/divers.ts`, `ts/render/divers.ts`, `ts/episodes.ts`, `ts/render/episodes.ts` and `ts/render/episodesShared.ts`. Those are the registries every feature edits. In 8 of 8 rolling weeks both rules fired. This week a single fix (`795ff41`) set T = 3 on all 32 experiences, so T is still a constant. The precise rules (the 5 renderer buckets and `tag:dense_xray_hud`) are drowned out by the two group rules.
- **Proposed spec text** (replace the two group rows in §2.2 Scoped T Rules):
  > `ts/divers.ts`, `ts/render/divers.ts`, `ts/episodes.ts`, `ts/render/episodes.ts`, `ts/render/episodesShared.ts` are **registry files touched by most features**. They **do not** add T. They are listed in the Global Churn banner instead. T comes only from the per-bucket renderer rules and `tag:` rules, plus, for registry files, the IDs named in the changed hunk (`git diff -U0 <last>..HEAD -- <file> | grep -o "'<id>'"`), capped at 3.
- The hunk-ID rule keeps the skill generic: the ID list comes from the inventory command.

### C2. In practice the picks are alphabetical (Should-Fix, design)
- **Evidence:**
  - Dec 7: all 5 slots were resolved by the alphabetical tie-breaker (S = 12 and T = 0 for everyone; C came only from tags).
  - Today: 2 of 2 slots (a 3-way and a 6-way tie).
  - With never-checked S = 12 against checked S ≈ 0.1–4, the scheduler is a **C-then-alphabetical sweep of the never-checked pool** for about 6 weeks (27 left ÷ 5).
- v05's signal for exactly the Dec 6 bug class, **E = shared-code reliance** (borrowed diver, habitat mismatch, never named in HUD/Gemini files), was dropped as "DeepForagers-specific". C (replay/dense X-Ray tags) measures *complexity*, not *reliance on shared fallbacks*, which is where the Dec 6 leaks lived (D:44).
- **Proposed spec text** (add to §2.1 Phase 0 step 4, and a CONFIG section):
  > **`R` — Shared-fallback reliance (0–2, optional, from CONFIG `reliance_tags`):** `+1` per tag (e.g. `borrows_foreign_diver`, `habitat_mismatch_with_borrowed_diver`). The tags are maintained in CONFIG like Complexity Tags, so the skill stays generic. Score = `S + T + C + R`. Tie-breaker step 4 becomes **rotation by last-pick order** (least recently *picked* first) instead of alphabetical, so equal scores rotate fairly instead of always favouring `a…`.
- This also brings back the decision you made on Dec 6 (see C6).

### C3. The 45-minute budget vs a 9-minute run (Should-Fix, spec realism)
- D:31 raised the ceiling from 30 to 45 min "for headroom". The only real run took **9 min**, with picks of 35–60 s against a 6 min box. Its report shows **no Ch1/2/4, fact card or Gemini evidence** per pick (phase2-trace § a). The budget isn't the limit; the **depth of the walk is never pinned down**. "PASS, 9 min" in §4 (D:220) counts speed as success.
- **Proposed spec text** (§2.1 Phase 1, new bullet):
  > **Minimum evidence per pick (a pick is not "walked" without it):** one screenshot per chapter 1–4 at 1280×800; the X-Ray on the busiest chapter; one fact card opened (named); the Gemini header/intro text (or "Gemini offline" noted); the identity check result naming the 4 surfaces; the phone shot of `busiest_ch`. A pick missing any of these is recorded `id (partial)` and counts as half a check for S.

### C4. Spec lookup and the legacy fallback can't be followed (Should-Fix, config)
- Folder slugs never equal canonical IDs.
  - Only 7 of 32 match by slug.
  - `whale` slug-matches two wrong folders.
  - A content grep hits `screensaver-mode` for every ID.
  - `beaked_whale`'s spec is still in `FUTURE_EPISODES/` although shipped.
- The REQUIREMENTS fallback has 0 canonical-ID mentions for 6 legacy episodes, and 1–2 lines for `hydrothermal` and `dvm`.
- **Proposed spec text** (replace §2.2 "Spec Lookup"):
  > `spec_map`: an explicit `<id>: <path to DESIGN.md or REQUIREMENTS.md#anchor>` table with one row per inventory ID (32 rows). Phase 0 hard-stops if an inventory ID has no row, so new episodes must register their spec. Legacy rows point to a REQUIREMENTS.md anchor; where the anchor has under 5 lines the pick is walked for **identity, layout and errors only** (no "built to spec" verdict).

### C5. Dirty tree vs untracked report folders, and the `-dirty` anchor (Should-Fix, skill text)
- 1 of 1 recorded runs is `-dirty`, and today's run was dirty only because of an untracked report folder.
- `git diff 0625fd3-dirty..HEAD` fails ("unknown revision").
- **Proposed spec text** (§2.1 Phase 0 step 1, and §2.3):
  > Use `git status --porcelain --untracked-files=no` plus a check that no **tracked** shipped file is modified; untracked files under `plans/` are ignored. When reading `<last-run-commit>` from LEDGER, strip a trailing `-dirty` before `git diff`. On a `-dirty` run, also list the uncommitted shipped files in the report (they were walked, but they're outside the diff).

### C6. The Decision Log was rewritten, not superseded (Should-Fix, process)
- v07 **edited the Dec 6 rows in place**:
  - The 30-minute row lost your quote (*"Once a week. So it is ok for it to be 30 minutes…"*) and the number.
  - The row *"pick 2–3 heroes + 2–3 deep stories chosen by how much they rely on shared code"*, with your quote *"we can even choose them based on how much of the common code is used to define them"*, was **deleted**.
  - Compare `design-history/05-957bacf-*.md` with `07-b7694b8-*.md`.
- AGENTS.md says to log each settled decision and "never change it silently". The Revisit row (D:13) says you reopened it, but the record of what was reversed is gone.
- **Proposed spec text** (restore the 2 rows, marked as superseded):
  > `| 2026-12-06 | ~30 min/week | … | Vijay: "Once a week. So it is ok for it to be 30 minutes of active running." | **Superseded 2026-12-07** by the 45-min row |`
  >
  > `| 2026-12-06 | Pick by shared-code reliance (E) | … | Vijay: "we can even choose them based on how much of the common code is used to define them" | **Superseded 2026-12-07** by S+T+C (generic skill); see C2 for re-adding reliance as CONFIG tags |`

### C7. The findings loop isn't closed (Must-Fix, process)
- §2.1 Phase 3 says "findings become fix specs under `plans/fixes/` as usual". The Dec 7 run's **4 Must-Fix items have no fix spec** (`plans/fixes/` contains only the template), and Must-Fix #4 (`index.html:484–485`, legend `(5)/(12)`) is still on screen (`shots/hubs-atlas-legend-still-5-12.png`).
- None of the 3 recommended smoke guards were added. The feature was then archived as complete.
- The weekly check produced evidence and nothing acted on it, which defeats its purpose. The "usefulness review after 4 walks" can't measure value if findings are never fixed.
- **Proposed spec text** (§2.3 ledger + Phase 0):
  > LEDGER gains a `Follow-ups` column: the fix id per Must-Fix, or `accepted: <reason>`. **Phase 0 step 1b:** list every Must-Fix from earlier rows whose follow-up is empty or whose fix folder is not in `plans/fixed/`, and show them in the confirm gate as **carried-over Must-Fix**. Archival of a weekly-check *feature* requires the first run's Must-Fix items to have follow-ups.
- Also: create the 4 fix specs from `plans/weekly_checks/20261207/report.md` now (they aren't part of this feature's code, but this feature promised them).

### C8. Verification evidence that can't be reproduced, and check-code reviewing an uncommitted skill (Should-Fix, process)
- §4 rows D:217–219 cite `dry-runs-1-to-3.mjs`, which exists nowhere.
- check-code PASS (17:45) came before the skill's first commit (17:58). The skill has one commit, so the reviewed text and its draft history aren't recoverable.
- **Proposed spec text** (§4 notes + §2.6):
  > Dry-run scripts used as verification evidence are saved under `plans/fixes/<id>/verification/` and archived with the folder. Skill edits in the agents repo are committed (not necessarily pushed) **before** `/check-code`, and the review row names the agents commit (`agents@<sha>`).

### C9. Smoothness never produces a signal in this setup (Nice-to-have, design)
- In both runs (Dec 7: 6 samples, today: 3) every sample was "not measurable" (SwiftShader, about 18–30 fps). The skill spends ~20 s per pick on a measurement that can't succeed headless.
- Audio, by contrast, *was* measurable on Dec 7 (peaks 0.0017–0.0824). My zero today was my own instrumentation, so I've withdrawn that claim.
- **Proposed spec text** (§2.1 Phase 1, smoothness bullet):
  > Take the comparison sample **first**. If it grades Poor, skip per-pick smoothness for the run and record "not measurable (rig)" once, saving the ~10 s per pick. Real smoothness checks need a headed browser with GPU; note in CONFIG `smoothness_capable: true|false`.
- **And for audio:**
  > If the analyser reads exactly 0 across a sample while clip-start events fire, report the audio as not measurable (instrument), never as a silent gap.

### C10. Small spec/skill mismatches (Nice-to-have, spec corrections)
- **D:57 cut order.** Replace "the last Deep Story's mobile pass" with "the last scored pick's mobile pass" (matches `SKILL:23`).
- **D:18 Track.** Replace with "`Both` — Track A N/A and Track B N/A: process, skill, and config only" (FIX_TEMPLATE allows only A / B / Both).
- **D:101 hubs "SHELL_CACHE version sanity".** Define a check that can fail: "the registered SW's shell cache name equals `SHELL_CACHE` in the served build, and, if any shipped asset changed since the last run, either `SHELL_CACHE` changed or the build-version reload path (`shouldReloadForBuildVersion`) is confirmed working by reloading after a rebuild". Today it is v102, unchanged across 12 shipped commits; that's probably fine because of stale-while-revalidate plus build-version reload, but neither run could have flagged it.
- **CONFIG busiest-chapter overrides.** Either add `beaked_whale: 3` and `barreleye_thief: 3` (the Dec 7 walker used Ch3) or record why Ch1 is right.
- **`SKILL:7` example URL.** Use `http://127.0.0.1:8124` to match the port split you set today.

## Was the revision net positive?
Yes. Phase 0 triage, the CONFIG contract and fail-closed smoke are real gains over v05.

But it replaced v05's **targeted** signal (reliance on shared fallbacks, from your own Dec 6 request) with signals that turn out flat (T) or tie-heavy (S). So the weekly picks are close to an alphabetical sweep, and it shipped without closing the loop from findings to fixes (C7). Neither problem needs the skill rewritten: both are CONFIG and spec edits (C1, C2, C7).
