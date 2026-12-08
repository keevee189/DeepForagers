# /check-feature: `global-ui-audit-and-guards`

**Verdict: `PASS AFTER FIXES`.** This is **not** a pass: sign-off stays blocked until a re-check reads `PASS`.
**Must-Fix: 1.** The Dec 7 weekly run's 4 Must-Fix findings never became fix specs, and two of them are still live: the legend `(5)/(12)` at `index.html:484–485`, and `const pillY = 94` at `ts/render/episodes/sensoryReef.ts:2987, 3006, 4386, 4405, 6128, 6147`.

- **Feature folder:** `plans/fixed/global-ui-audit-and-guards/` (archived 2026-12-08, `da25f64`)
- **Reviewed:** `da25f64` on `20261208`
  - Walked in the worktree `/home/antigravity_users/work/DeepForagers-feature-check`, branch `20261208-global-ui-audit-and-guards-review`.
  - Agents repo at `91be94b`, the `origin/main` tip for the skills.
- **Live URL:** `http://127.0.0.1:8124`, my port from now on. 8123 is reserved for your manual checks.
- **Date:** 2026-12-08. **Reviewer:** Claude, in a fresh session, not the agent that built the feature.

## Contents of this folder
| File | What |
| :-- | :-- |
| `report.md` | This record |
| `phase1-walk.md` | Code-blind walk: `/check-weekly … --dry-run --picks 2 --minutes 15`, with the ambiguity list A1–A12 |
| `phase2-trace.md` | Requirement trace R1–R24 and adversarial checks a–g, with retractions |
| `phase3-drift.md` | Unrequested behaviour, shared-code side effects, later-commit verdicts |
| `design-critique.md` | R23: design revisions 02–05 vs 07/08, and corrections C1–C10 with exact text |
| `design-history/` | All 16 versions of the DESIGN.md, plus `INDEX.md` |
| `skills-history/` | All agents-repo versions of `check-weekly` / `check-ui` SKILL.md, plus `INDEX.md` |
| `shots/` | 30 screenshots |

## Brief
- **Scope (your request):** review both the **implementation** and the **design itself across revisions**. The first spec was made with Claude; the big revision was done with Antigravity. That's R23, in `design-critique.md`.
- **Acceptance scenes:** a real run of the skill as a dry run (`--dry-run --picks 2 --minutes 15`, real smoke), which walks 2 data-picked experiences at 1280×800 plus their busiest chapter at 390×844, and the shared hubs.
  - The picks were `humboldt_squid_double_life` and `bluefin_tuna`.
  - The plans/weekly_checks files were read as delivered artefacts.
- **Post-spec decisions (chat):**
  - `--picks / --minutes / --dry-run` (`589f4b6`) and `--skip-smoke` (`ddea010`), both in the Decision Log D:40–41.
  - Today you set port 8124 for Claude and 8123 for you.
- **Known gaps:** none were declared.
- **Test setup:**
  - I installed Playwright Chromium today, with your OK (Chrome Headless Shell 159.0.8154.6).
  - Gemini is offline, because the worktree has no `.env` (`/api/health` → `geminiEnabled:false`).
  - During the walk, another session's `npm run stop` killed my 8124 server once (exit 143). I restarted it on 8124.

## Tests and smoke (in the worktree at `da25f64`)
| Command | Result |
| :-- | :-- |
| `npm ci` | 44 packages, 0 vulnerabilities |
| `npm run typecheck` | pass |
| `npm run build` | pass |
| `npm test` | **383/383** pass, 58 suites, ~8.6 s |
| `npm run test:ui` | Without Chromium: 41 cancelled, **no summary**, so the fail-closed path works (test-rig note). With Chromium, 3 runs: **41/41**, `UI_SMOKE_SUMMARY={"passed":41,"failed":0,"counts":{"systemic":0,"crash":0,"interaction":0,"layout":0},"score":0,"threshold":5,"tripped":false}`, ~36 s of tests (~60 s with the build) |

## Footprint
**Files changed by the feature's own commits** (`git log --all --grep global-ui-audit-and-guards --name-only`):
- In this repo: `AGENTS.md`, `plans/fixes|fixed/global-ui-audit-and-guards/DESIGN.md`, `plans/weekly_checks/CONFIG.md`, `plans/weekly_checks/LEDGER.md` and `plans/weekly_checks/20261207/report.md`. The archive commit also touched `plans/fixed/runtime-text-guard/DESIGN.md` and `plans/fixed/ui-smoke-guard/DESIGN.md` (link updates).
- In the agents repo: `skills/check-weekly/SKILL.md` (new) and `skills/check-ui/SKILL.md` (identity line), both in `91be94b`.
- Of these, the DESIGN names all except the Dec 7 `report.md`, which the DESIGN's own §4 dry-run row produced.

No shipped app file was changed; the Track is process only. Footprint check: 5 of 5 repo files expected; 7 including the archive-link edits.

**Later commits that touched the footprint or its inputs**, one verdict each (details in `phase3-drift.md`):

| Commit | Verdict |
| :-- | :-- |
| `795ff41` xray-pill-followup implemented | Harmless to this feature's files. It **exposes** R9: alone, it set T = 3 for all 32 experiences. It didn't fix the Dec 7 `pillY = 94` items. |
| `5adec96` xray-pill-followup archive | Harmless |
| `375aa70` merge 20261207 into the imple branch | Harmless |
| `6b91dee` check-feature-skill implemented (AGENTS.md +6) | Harmless: a sibling section |
| `3643d0d` check-feature-skill archive | Harmless |
| agents `3eb3e72` (before `91be94b`) | Not later; harmless base for the identity line |

## Requirement table (summary; evidence in `phase2-trace.md`)
| R# | Requirement | Status |
| :-- | :-- | :-- |
| R1 | Skill only in the agents repo, generic, user-neutral | built |
| R2 | `--picks/--minutes/--dry-run/--skip-smoke` | built (dry run verified writes nothing) |
| R3 | Budget, time-box, cut order | **changed**: `SKILL:23` "last scored pick" vs D:57 "last Deep Story" |
| R4 | Clean tree + `-dirty` | built, flawed (untracked folders count as dirty) |
| R5 | Last-run anchor | **partial**: `git diff 0625fd3-dirty..HEAD` gives "unknown revision" |
| R6 | Smoke required, fail-closed | built (both paths seen live) |
| R7 | Weighted breaker and short-circuit | built; short-circuit never exercised live |
| R8 | Global Churn banner | built |
| R9 | S/T/C | built as written; **T flat in 8 of 8 weeks** |
| R10 | Slots and tie-breakers | built (Dec 7 picks recomputed and match) |
| R11 | Confirm gate | built |
| R12 | Phase 1 content | built in the skill; the **Dec 7 run carried it out only in part** |
| R13 | Phase 2 trace | built |
| R14 | Phase 3 record; findings become fix specs | **partial**: the loop isn't closed (Must-Fix 1) |
| R15 | CONFIG matches D §2.2 | built (byte-identical) |
| R16 | Inventories 8/24 · renderer coverage · busiest-chapter overrides · spec lookup / legacy fallback | built · built · built (9/9) · **partial** (lookup 7/32 by slug; REQUIREMENTS thin for 6 legacy) |
| R17 | LEDGER format and rules | built |
| R18 | check-ui identity check (`UI:52`) | built |
| R19 | AGENTS.md sections (`:113–120`) | built |
| R20 | Skill commits pushed | built, but committed **after** check-code passed it |
| R21 | §4 verification claims | **partial**: `dry-runs-1-to-3.mjs` exists nowhere |
| R22 | Moved-out items exist | built |
| R23 | Design critique across revisions | done: `design-critique.md` |
| R24 | Track declaration | **changed**: "Neither" is not a FIX_TEMPLATE option |

## Findings

### Must-Fix
1. **The weekly check's findings never became fix specs (R14), and its Must-Fix bugs are still live.**
   - **Where:**
     - `plans/fixes/` holds only `FIX_TEMPLATE.md`.
     - `index.html:484–485` still reads `Foraging Heroes (5)` / `Deep-Sea Stories (12)`; the inventory is 8 / 24.
     - `ts/render/episodes/sensoryReef.ts:2987, 3006, 4386, 4405, 6128, 6147` still hardcode `const pillY = 94`.
     - None of the 3 guard candidates in `plans/weekly_checks/20261207/report.md:96–99` reached `tests/ui/smoke.ui.ts`.
   - **What can go wrong:** the weekly check finds real rot, nobody acts on it, and the "usefulness after 4 walks" review then measures a check whose value never got used. Meanwhile users see wrong counts on the landing page.
   - **Repro (visible):** open `http://127.0.0.1:8124/` at 1280×800 and look at the top-right legend.
     - Expected: 8 / 24, matching `All 32` (Dec 7 report Must-Fix #4).
     - Actual: `(5)` / `(12)`. Screenshot `shots/hubs-atlas-legend-still-5-12.png`.
   - **Fix:**
     - Raise fix specs for the Dec 7 Must-Fix items 1–4 (and Should-Fix 1, `#mob-depth` unit).
     - Adopt C7: a `Follow-ups` column in the LEDGER, with carried-over Must-Fix items shown at the Phase 0 confirm gate.
   - **Escaped:** the feature's own archival gate (check-code reviewed process files and couldn't see that the follow-up was missing). The legend bug also escaped `/check-code`, `/check-ui` and `test:ui` originally.

### Should-Fix
2. **T doesn't scope (R9).**
   - **Where:** `plans/weekly_checks/CONFIG.md`, the "Scoped T Rules" `group:Heroes` / `group:Deep Stories` rows. Those registry files changed in every rolling week (8 of 8).
   - **What can go wrong:** this week, T = 3 for all 32, so T adds no ranking signal.
   - **Fix:** C1. **Escaped:** check-code (no test of the scoring against real history).
3. **Picks are effectively alphabetical (R9/R10).**
   - **Where:** `SKILL:58–62` tie-breaker, combined with S = 12 for every never-checked experience.
   - **What can go wrong:** 5 of 5 Dec 7 slots and 2 of 2 today were settled alphabetically, and your Dec 6 "shared-code reliance" signal is gone.
   - **Fix:** C2. **Escaped:** check-code.
4. **The `-dirty` anchor breaks `git diff`, and untracked folders make a tree dirty (R4/R5).**
   - **Where:** `SKILL:31, 33` and D:71–72.
   - **What can go wrong:** run #2, the first real one after the dirty baseline, can't compute `changed_files`.
   - **Fix:** C5. **Escaped:** check-code.
5. **Spec lookup can't be followed (R16e/d).**
   - **Where:** CONFIG "Spec Lookup" and `SKILL:85`.
   - **What can go wrong:**
     - Only 7 of 32 IDs match by folder name.
     - `whale` matches 2 wrong folders.
     - A content search also hits `screensaver-mode` for every ID.
     - REQUIREMENTS.md doesn't name 6 legacy IDs at all.
   - **Fix:** C4. **Escaped:** check-code.
6. **Unreproducible evidence, and a skill reviewed before it was committed (R20/R21).**
   - **Where:** D:217–219 (`dry-runs-1-to-3.mjs` is gone). check-code `80b3610` at 17:45:02 came before agents `91be94b` at 17:58:08.
   - **Fix:** C8. **Escaped:** check-code (it reviewed working-tree text).
7. **Walk depth isn't defined (R12, spec realism).**
   - **Where:** `plans/weekly_checks/20261207/report.md:7, 31–37`.
   - **What can go wrong:**
     - Picks took 35–60 s against a 6 min box.
     - There's no Ch1/2/4, fact-card or Gemini evidence per pick.
     - Ch3 was used for beaked_whale and barreleye against CONFIG's Ch1.
     - §4 records "PASS, 9 min".
   - **Fix:** C3 (minimum evidence per pick), plus a CONFIG busiest-chapter fix (C10). **Escaped:** check-code.
8. **`npm run stop` kills every server on the machine.** This predates the feature.
   - **Where:** `package.json:23` (`pkill -f '[d]ist-server/server.js'`), recommended in README `:116`.
   - **What can go wrong:** it killed this review's 8124 server mid-walk (exit 143).
   - **Fix:** make it port-aware, e.g. `fuser -k ${PORT:-8123}/tcp`.
   - **Escaped:** none applicable (dev tooling).

### Nice-to-have
9. **Duplicate bluefin beat titles.** `ts/divers.ts:2137` (80 m milestone) and `ts/divers.ts:2179` (`diveStart`) are both `'1st Dorsal & Pectorals Folded Flush'`, so the Story Archive fly-out (`ts/ui/controllers.ts:381`, `:428`, from 2026-11-27) looks like a badge over an identical dock headline (`shots/bluefin_tuna-desktop-ch2-xray.png`).
   - This predates the feature.
   - Fix: give the 80 m beat its own title. Escaped: text review (duplicates across beats aren't flagged).
10. **Report and measurement hygiene.**
    - The Dec 7 report files pass notes as findings (`report.md:73, 76–77`), so the ledger reads `Should = 1`, and that one real Should-Fix is the `#mob-depth` unit.
    - Smoothness was "not measurable" in all 9 headless samples across both runs. Take the comparison sample first and skip per-pick smoothness when it grades Poor (C9).
    - Escaped: check-code.

**Retracted during the review:**
- *Bluefin "badge over dock" Should-Fix:* it's the archive animation (item 9).
- *"Audio unmeasurable here":* the Dec 7 run measured peaks of 0.0017–0.0824 in the same container, so my zero reading came from my own instrumentation.

## Phase 1 limitations
- Smoothness couldn't be measured headless (comparison `whale` 5.8 % smooth). No smoothness verdict was given.
- My audio meter read zero because of my instrumentation, not the app. There are no audio findings, and the listen checks in `phase1-walk.md` stand.
- Gemini was offline (no `.env`), so Gemini relevance wasn't checked.
- My scripted hubs pass **missed** the live legend `(5)/(12)` bug. I found it only in Phase 2 by tracing the Dec 7 report. A scripted walk is shallow, which supports C3.
- One fact-card click missed its target (`shots/*-factcard-attempt.png`), so fact cards are not verified.

## Test candidates (assertions to add to `tests/ui/smoke.ui.ts`)
1. **Legend counts:** at `/` 1280×800, each `.atlas-legend-item` count equals the live inventory. Heroes `(N)` must equal the number of Hero cards in the `All` list view, and Deep-Sea Stories `(M)` must equal the number of Story cards; both must agree with the `All 32` total.
2. **Top pill clearance:** for each `replay_or_zoom` episode at 390×844 on `busiest_ch`, the top-centre canvas replay or phase pill's top edge is at or below the `#mobile-telemetry-bar` bottom + 8 px. The pill rect would be exposed through the existing `__test` or HUD-layout probe, if one exists, or else checked with a pixel-row probe under the bar.
3. **Mobile depth unit:** `#mob-depth` text matches `/\d( m|%)$/` in episode mode (from Dec 7 Should-Fix 1).
4. A **unit test for the weekly scoring:** a fixture LEDGER plus a fixture `changed_files` list must give a non-constant T. Only possible if scoring moves into a script; until then, document it in the skill.

## Proposed spec corrections (for your approval; exact text in `design-critique.md`)
| # | Correction |
| :-- | :-- |
| C1 | Registry files go in the churn banner only. T comes from renderer buckets, tags, and the IDs named in changed hunks. |
| C2 | Optional reliance score `R` from CONFIG `reliance_tags`, so score = S+T+C+R. Break ties by least recently *picked*, not alphabetically. |
| C3 | Minimum evidence per pick; a pick missing any item is recorded as `id (partial)`. |
| C4 | Explicit `spec_map` with one row per inventory ID. Phase 0 stops if an ID has no row. Thin legacy specs get an identity, layout and errors check only. |
| C5 | Use `--untracked-files=no` and check that no tracked shipped file is modified. Strip `-dirty` before `git diff`, and list the uncommitted shipped files in the report. |
| C6 | Restore the two Dec 6 Decision Log rows (30 min, and shared-code reliance with your quotes), marked "Superseded 2026-12-07". |
| C7 | LEDGER `Follow-ups` column; carried-over Must-Fix items shown at the confirm gate; fix specs for the Dec 7 findings. |
| C8 | Keep verification scripts under the fix folder. Commit skill edits before `/check-code`, and cite `agents@<sha>` in the review row. |
| C9 | Comparison sample first; skip per-pick smoothness if it grades Poor. A zero analyser reading while clips start means "not measurable", never a silent gap. |
| C10 | D:57 cut-order wording; D:18 Track → `Both` (each N/A); a "SHELL_CACHE sanity" check that can actually fail; CONFIG busiest-chapter overrides for beaked_whale and barreleye; `SKILL:7` example URL → 8124. |

The design was a net improvement in triage and generality (Phase 0 smoke plus breaker, fail-closed, the CONFIG contract). But it turned a targeted signal into flat ones and shipped without closing the loop from findings to fixes. C1, C2 and C7 fix that without rewriting the skill.

## Review row (paste into `DESIGN.md` §4)
`| \`/check-feature plans/fixed/global-ui-audit-and-guards http://127.0.0.1:8124\` | PASS AFTER FIXES | 2026-12-08 | Reviewed da25f64 on 20261208; Must-Fix: 1; report: plans/code_reviews/20261208_global-ui-audit-and-guards_feature_check/report.md; deferred: C1–C10 spec corrections (awaiting approval), Should-Fix 2–8, Nice-to-have 9–10 |`
