# Fix Spec: End-to-End Micro-Issues Pipeline (`micro-issues`)

> **How to use:** Active process/tooling spec (`Status: Exploring`). Do not modify production code, tests, or shared skills until signed off (*"Fix spec approved"*). Keep in `plans/fixes/micro-issues/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/micro-issues/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-15 | Ideation settled across 5 areas; awaiting *"Fix spec approved"* |
| 2a — Build & Polish | Pending | | |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(micro-issues): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling` (Track A & Track B both N/A — see §3)
- **Governing standards (if Track B):** N/A — process/tooling & test-guard update only (no rendered app behavior or shipped client bundle changes).

## 1. Problem & Root Cause
The local-agent micro-fix loop (`dispatch-fixes` + `oc-card.mjs` + `check-fixes` + `plans/fixes/micro/`) has five concrete gaps between ideation, execution, review, and queue upkeep:

1. **Dispatch git race & fragile ops (`$AGENT_HOME/agents/skills/dispatch-fixes/SKILL.md`):**
   - Step 3 launches `oc-card.mjs` in the worktree (which makes per-card commits), and Step 4 then creates and commits `plans/fixes/micro/batches/<YYYYMMDD>-<slug>.md` in the same worktree — risking `git index.lock` races or dirty-tree errors mid-run.
   - `oc-card.mjs` writes logs to a timestamped `$AGENT_HOME/agents/tools/reports/<YYYYMMDD>/oc-card-<HHMM>/` folder outside the worktree, which isn't known before launch and adds sandbox friction when `check-fixes` reads logs.
   - Busy check relies only on `journalctl -u ollama -n 3` (Ollama logs requests on completion, so an in-flight generation can be missed).
   - Launch notes reference `Neon` instead of `Antigravity`.
2. **Batch review gaps (`$AGENT_HOME/agents/skills/check-fixes/SKILL.md` & `tests/standards-sync.test.ts:161`):**
   - On `FAIL, attempt 1`, `check-fixes` §3 rewrites the card for the next batch without reverting the failed card's code/test commits from `<batch-branch>`, leaving broken code on the mergeable branch.
   - §2/§3/§5 run `npm run typecheck && npm test` and `/check-ui` without a clean full rebuild (`dist/` + `dist-test/`), risking stale build artifacts.
   - `Attempt` tracking diverges: `dispatch-fixes` §1 looks for two `Attempt` lines in review rows while `check-fixes` §3 puts `Attempt 1: <why>` in the card body.
   - **`tests/standards-sync.test.ts:161`** uses `lines.find((line) => /^\|\s*`\/check-(code|fixes)\b/.test(line))` — taking the *first* matching row instead of the *last*. Any archived micro card that failed Attempt 1 (`FAIL (Attempt 1)`) and later passed Attempt 2 (`PASS`) would fail the archive guard.
   - §5 omits own-port (`8129` Antigravity / `8124` Claude; never `npm run stop`) reminder; §6 merge handoff omits `git worktree remove` and `git branch -d`.
3. **No continuous capture from reviews (`check-code`, `check-ui`, `check-feature`, `check-weekly`, `check-fixes`):**
   - Non-blocking glitches spotted during manual reviews stay buried in chat/reports instead of feeding `plans/fixes/micro/` (for `local-ok` items) and `plans/fixes/` (for `needs bigger model` items).
   - `plans/fixes/micro/README.md` still caps `local-ok` at `1–2 files, < ~50 lines`, which predates the giant-file split (~600-line modules) and >95% preamble KV-cache optimization.
4. **No cross-review de-duplication or `Declined` memory:**
   - Repeated `check-*` runs (especially `check-weekly` and re-checks) have no lightweight anchor check against active cards, declined candidates, or previously shipped fixes, risking duplicate cards or re-proposing rejected items every week.
5. **No queue / staleness nudge:**
   - Approved micro cards can sit until their `file:line` / symbols bit-rot, and `Exploring` cards can pile up unreviewed, with no periodic check or daily automation.

## 2. Proposed Fix & Files Touched

### A. In `DeepForagers` (this repo)
1. **`plans/fixes/micro/README.md`:**
   - Update `local-ok` guidance from `1–2 files, < ~50 lines` to **`2–5 files total`** (i.e. `DESIGN.md` + test + 1–3 source files, bounded diff ~≤150 lines, every file & symbol pinned in `Allowed files`, clear failing-test oracle, no architectural refactors).
   - Add **`Anchor`** (`file :: symbol | symptom` and/or `experience :: element | symptom`, never line numbers) and **`Created`** (`YYYY-MM-DD`) columns to the active Index table; document that archived cards leave the active index so the file stays compact.
   - Add a shared **`## Declined / Won't-Fix`** table (`Anchor | Scope (Micro/Major) | Date | Reason`) covering both declined micro and major review candidates so `check-*` reviews read one file.
   - Update the card template's Review record rows to use `/check-fixes <batch>` and unified `FAIL (Attempt 1)` / `PASS ...` format; document checking `plans/fixes/shipped/` at card-creation time (catching already-fixed items and flagging regressions as *"Regression of `shipped/<old-id>`"*).
   - Document the queue & staleness nudge thresholds:
     - **Dispatch nudge:** `Approved` (`local-ok`) ≥ 5, OR `Approved` ≥ 2 with oldest `Approved` card ≥ 7 days or latest batch in `plans/fixes/micro/batches/` ≥ 7 days ago.
     - **Triage nudge:** `Exploring` ≥ 6.
2. **`AGENTS.md`:**
   - Add one concise line under *Micro Cards (local agent)* noting that `check-*` reviews end with `Micro Non-Blocking` / `Major Non-Blocking` candidates deduped against `plans/fixes/micro/README.md`, and emit a 1-line queue nudge when thresholds are tripped.
3. **`tests/standards-sync.test.ts`:**
   - Update the archived review-row check (line 161) to inspect the **last** matching `/check-(code|fixes)` row (`findLast` / reverse search) rather than the first, and add a unit test verifying that `FAIL (Attempt 1)` followed by `PASS (check-fixes fixed: ...)` passes while a latest row of `FAIL` or `PASS AFTER FIXES` still fails.

### B. In `$AGENT_HOME/agents` (shared skills & tooling)
*(Note: lives outside this repo; edits applied directly or handed to Vijay for installation where sandbox-restricted, followed by `opencode reload` if opencode commands change.)*
1. **`skills/dispatch-fixes/SKILL.md`:**
   - **Step 2 (Worktree):** Also add `.oc-card` to `$(git rev-parse --git-common-dir)/info/exclude`.
   - **Swap Steps 3 & 4:** Create and commit `plans/fixes/micro/batches/<YYYYMMDD>-<slug>.md` (with deterministic output path `.oc-card/<YYYYMMDD>-<slug>/`) **before** launching `oc-card.mjs`.
   - **Launch step:** Pass `--out .oc-card/<YYYYMMDD>-<slug>` to `oc-card.mjs`; check `pgrep -af "oc-card|opencode"` alongside `journalctl -u ollama -n 5`; rename `Neon` → `Antigravity` (noting background execution + likely outside-sandbox approval for local Ollama/opencode).
   - **Gate (§1):** Check the card's **Review record** table for two `FAIL` rows (or `Attempt 2`) as the shared attempt-limit source of truth.
2. **`tools/oc-card.mjs`:**
   - Support `--out <dir>` so `dispatch-fixes` can place run artifacts (`summary.md`, `*-stats.txt`, `*.log`) deterministically inside `<worktree>/.oc-card/<YYYYMMDD>-<slug>/` (keeping the existing timestamped default if `--out` is omitted).
3. **`skills/check-fixes/SKILL.md`:**
   - **Inputs:** Read `oc-card` output from the deterministic path recorded in the batch record (`.oc-card/<YYYYMMDD>-<slug>/`).
   - **Sequential card-by-card processing (§1–§3):** Process cards one at a time on `<batch-branch>`. PASSes stay; any card that fails PASS criteria has its code/test commits **fully reverted** (`git revert` / restore non-`DESIGN.md` files from `<base>`), its card updated (`FAIL (Attempt 1)` + rewritten spec set to `Exploring` for re-approval, OR after Attempt 2 fail handled directly by the big model — Qwen never gets a 3rd try), and committed after each card.
   - **Clean full rebuild (§2, §3, §5):** Clear `.gitignore`'d build outputs (`dist/`, `dist-test/`) and run `npm run typecheck && npm run build && npm test` from scratch before final validation and before `/check-ui`.
   - **Shared `Attempt` format (§3):** Record attempts exclusively in the card's Review record table: `FAIL (Attempt 1)`, `PASS`, `PASS (check-fixes fixed: …)`, `PASS (Attempt 2 — big-model fixed: …)`.
   - **Batch `/check-ui` (§5):** Explicitly require own agent port (`8129` Antigravity, `8124` Claude; never `8123`), fresh clean build, and killing only its own server PID (never `npm run stop`).
   - **Handoff (§6):** Include worktree and branch cleanup in the merge command:
     `git checkout <base> && git merge --ff-only <batch-branch> && git worktree remove ../<Project>-local-<slug> && git branch -d <batch-branch>` (noting `--no-ff`/rebase if `<base>` advanced).
   - Add the standard **Micro / Major Non-Blocking** footer + queue nudge (below).
4. **`skills/check-code/SKILL.md`, `skills/check-ui/SKILL.md`, `skills/check-feature/SKILL.md`, `skills/check-weekly/SKILL.md`:**
   - Add a read-only footer section **`## Non-Blocking Candidates`** split into two subsections (only observable glitches, broken invariants, or missing guard tests — no stylistic nitpicks; round-2+ re-checks emit only net-new items):
     - **`### Micro Non-Blocking` (`M1`, `M2`, …)** — `local-ok` candidates (2–5 files incl. spec + test, clear test oracle, no refactors) → `plans/fixes/micro/<id>/`
     - **`### Major Non-Blocking` (`J1`, `J2`, …)** — `needs bigger model` candidates → `plans/fixes/<id>/`
     - Row columns: `| # | Suggested ID | Anchor | Goal & test / repro idea |`
   - **De-duplication step:** Before emitting candidates, read `plans/fixes/micro/README.md` (active Index + `Declined / Won't-Fix`) and `ls plans/fixes/`. (`check-ui` remains strictly code-blind: it uses `<experience> :: <element> | <symptom>` anchors and ignores code paths.) Matching open items become a 1-line `Already tracked: <id> (<Status>)` note; matching `Declined` items are suppressed unless escalated to Must-Fix.
   - **Queue & staleness nudge:** Using the same `plans/fixes/micro/README.md` read + `ls plans/fixes/micro/batches/`, emit a 1-line nudge *only* if a threshold is tripped (`Approved` ≥ 5, OR `Approved` ≥ 2 with oldest card / last batch ≥ 7d; `Exploring` ≥ 6).

### C. Daily Automation (after spec sign-off)
- Set up a lightweight once-a-day read-only scheduled automation in **Antigravity** (via the `automation` skill) and provide the matching daily scheduled prompt for **Claude** that checks `plans/fixes/micro/README.md` and `plans/fixes/micro/batches/` and notifies Vijay **only** when a dispatch or triage threshold is tripped.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — process/tooling, documentation, and test-guard fix only; no UI, routing, or runtime app state is modified.`

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no visual rendering, simulation, audio, or science claims are modified.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | Includes updated `tests/standards-sync.test.ts` |
| Live browser check (`1280×800` & `390×844`) | N/A — nothing shipped changed | | Process/tooling & tests only |
| Local checkpoint commit (`fix(micro-issues): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/micro-issues` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/micro-issues <base-branch> <url>` | N/A — nothing shipped changed | | Process/tooling & tests only |
