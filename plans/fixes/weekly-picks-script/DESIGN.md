# Fix Spec: check-weekly picks script (`weekly-picks-script`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-09 | "fix spec approved". From the Dec 9 prompt audit (item W1); Vijay approved the idea and the location (in the skill folder, not this repo). |
| Implemented | Implemented | 2026-12-09 | Agents repo: `4f452e8` (`fix(weekly-picks-script): implemented`) + `aabd25e` (`fix(weekly-picks-script): address check-code findings`) |
| Archived | Pending | | |

- **Track:** `N/A`. This is review tooling in the global agents repo. No app code, routing or rendering changes.
- **Governing standards:** none touched.

## 1. Problem & Root Cause
`/check-weekly` makes the model do deterministic arithmetic by hand on every run (`agents/skills/check-weekly/SKILL.md`, Active budget section and Phase 0 steps 4–5):
- the minute budget: `overhead`, `phase1`, `hubs_reserve`, `pick_budget` and `grace`, with three override cases;
- the `S + T + C` score for every experience, from LEDGER.md, `git diff --name-only` and CONFIG.md's Scoped T Rules and Complexity Tags;
- slot allocation: the group floor, pooled slots and the rotating slot, with a four-level tie-breaker and three `N` cases.

The inputs fully decide the output, so a script gets it exactly right. The model gets it roughly right, spends thinking on it, and can't be checked. Compute is scarce, so this is waste.

## 2. Proposed Fix & Files Touched
Move that arithmetic into one dependency-free Node script inside the global skill, so the skill stays universal: every project-specific input already lives in that project's `plans/weekly_checks/CONFIG.md`.

**Files (agents repo, `/home/antigravity_users/agents`):**
- `skills/check-weekly/picks.mjs` (new): run from the project root.
  - `node <skill>/picks.mjs [--picks N] [--minutes M] [--skip-smoke] [--dry-run] [--json]`
  - Testing-only flags: `--root <dir>` (project root instead of the cwd), `--today YYYY-MM-DD` (fixed run date) and `--changed-files <file>` (a newline list used instead of `git diff`).
  - Reads `plans/weekly_checks/CONFIG.md` and `LEDGER.md`, runs each group's `Inventory command`, and runs `git diff --name-only <last-run-commit>..HEAD`, where the last-run commit is the most recent `Open` or `Override` row with `-dirty` stripped.
  - Applies exactly the rules the skill states today: S staleness with the never-checked default `max(12, maxS + 4)`, T scoped rules capped at 3 (0 on a baseline run), C complexity tags, the tie-breaker, slot cases, busiest chapter overrides and the budget formulas.
  - Prints the Global Churn banner, the Pick Table (`# | ID | Group | Slot | S | T | C | Score | Busiest Ch | Reason`) and the budget line (`phase1`, `hubs_reserve`, `pick_budget`, `grace`, tight-budget warning). `--json` prints the same data as JSON.
  - Exits non-zero with a clear message on a missing or unparseable CONFIG.md or LEDGER.md, a failing inventory command, or `--skip-smoke` without `--dry-run`.
  - It does not run `smoke_command` and does not write LEDGER.md: the skill keeps doing both.
- `skills/check-weekly/picks.test.mjs` (new): `node --test` cases against small fixture CONFIG and LEDGER files in `skills/check-weekly/fixtures/`. Cover a baseline run, a normal run with T hits, each `N` case (`N = 1`, compact, standard), tie-breaker order, deferred picks excluded, `-dirty` commits and the `--minutes` and `--skip-smoke` budget cases, including the worked examples already in the skill (`M = 45`, `M = 15`, `--picks 3 --minutes 6 --dry-run --skip-smoke`).
- `skills/check-weekly/SKILL.md`: replace the budget formulas and Phase 0 steps 4–5 with: "Run `node /home/antigravity_users/agents/skills/check-weekly/picks.mjs [flags]` from the project root. Use its Pick Table and budget as is; if they look wrong, say so at the confirm gate rather than recomputing by hand." Keep the rules as a short prose description of what the script does, so a reader can still follow it.

**Not touched:** DeepForagers code and tests. Under the global rules, repo tests must not depend on skill files.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A. No app UI or routing changes.

### Track B — Visual, Simulation & Standards Retrofit
N/A. No rendering or on-screen copy changes.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test skills/check-weekly/picks.test.mjs` (agents repo) | PASS 14/14 | 2026-12-09 | At `aabd25e` |
| Run against DeepForagers: `--dry-run` output matches a hand check of 2 picks | Ran; hand check not done | 2026-12-09 | Output below (`picks.mjs --dry-run --root DeepForagers`, at `aabd25e`) |
| `/check-weekly <url> --dry-run --skip-smoke --picks 2 --minutes 6` completes using the script | | | Agent port 8124 / 8129 |
| Local checkpoint commit (`fix(weekly-picks-script): implemented`) | Done | 2026-12-09 | Agents repo `4f452e8`; fixes `aabd25e` |
| /check-code | PASS AFTER FIXES | 2026-12-09 | Reviewed 4f452e8; Must-Fix: 2; deferred: none |
| /check-code | PASS | 2026-12-09 | Reviewed 4f452e8, fixes verified at aabd25e; deferred: Should-Fix 1 (warn on unknown T/tag references), Should-Fix 2 (budget >= phase1 > hubs check) |
| `/check-ui` | N/A | | Nothing shipped in the app changes |

**Dry-run on DeepForagers (2026-12-09, agents `aabd25e`):**

Run date 2026-12-09 · last-run commit 0625fd3-dirty, 88 files changed since · 32 experiences

**Global Churn:** index.html, styles.css, ts/app.ts, ts/atlasMap.ts, ts/pwa.ts, ts/renderer.ts, ts/simEngine.ts, ts/ui/controllers.ts

| # | ID | Group | Slot | S | T | C | Score | Busiest Ch | Reason |
| :-: | :--- | :--- | :--- | --: | --: | --: | --: | :-: | :--- |
| 1 | `bluefin_tuna` | Heroes | group floor | 12 | 3 | 1 | 16 | 1 | never checked; 3 scoped files changed; tags: dense_xray_hud |
| 2 | `humboldt_squid_double_life` | Deep Stories | group floor | 12 | 3 | 2 | 17 | 3 | never checked; 4 scoped files changed; tags: replay_or_zoom, dense_xray_hud |
| 3 | `mantis_shrimp_strike` | Deep Stories | pooled | 12 | 3 | 2 | 17 | 3 | never checked; 5 scoped files changed; tags: replay_or_zoom, dense_xray_hud |
| 4 | `sailfish_invisible_sword` | Deep Stories | pooled | 12 | 3 | 2 | 17 | 3 | never checked; 4 scoped files changed; tags: replay_or_zoom, dense_xray_hud |
| 5 | `blue_whale_gulp` | Deep Stories | rotating | 12 | 3 | 0 | 15 | 1 | never checked; 3 scoped files changed |

**Budget:** 45 min total · overhead 10 · Phase 1 35 (hubs 4) · per pick 6 min target, 7 min hard stop
