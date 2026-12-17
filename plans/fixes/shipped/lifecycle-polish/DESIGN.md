# Fix Spec: Lifecycle Skills Polish & Escalated Micro-Card Sweeps (`lifecycle-polish`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-17 | "spec approved" — committed as `spec(lifecycle-polish): approved` (`d9e07b7`) |
| 2a — Build & Polish | Complete | 2026-12-17 | Triggered via `/build lifecycle-polish-spec`; all 10 files updated, `DeepForagers` (`525/525`) & `scaffold-project` smoke tests green |
| 2b — Checkpoint & Review | PASS | 2026-12-17 | Checkpoints `74f17e4` / `agents@3369f4d`; `/check-code` `M1`/`M2`/`S1`–`S4` fixed & verified `PASS` at `cb5092b` / `agents@cdffbb5`; `/check-ui` `N/A` |
| Archived | Implemented | 2026-12-17 | `/ship` — archived to `plans/fixes/shipped/lifecycle-polish/` |

- **Track:** `Process / Tooling` (`Track A` and `Track B` both `N/A — process, skills, templates, and test comments/guards only; nothing shipped to the browser changes`)
- **Repos touched:**
  1. `DeepForagers` (`$AGENT_HOME/DeepForagers`) — `plans/episodes/DESIGN_TEMPLATE.md`, `rules/skills/build.md`, `tests/fixtures/text-guard.ts` (comment only), `plans/fixes/micro/README.md`.
  2. `$AGENT_HOME/agents` (`/data/agent-home/agents`) — `skills/build/SKILL.md`, `skills/verify-build/SKILL.md`, `skills/ship/SKILL.md`, `skills/check-ui/SKILL.md`, `skills/check-code/SKILL.md` (`M1` `<feature-folder>...` multi-card arg), `skills/ideate/SKILL.md`, `skills/scaffold-project/templates/tests/standards-sync.test.ts`.
  *(Separate local commits in each repo; one `/check-code` review covering both. Neither global `AGENTS.md` (`6,939 B ≤ 7 KB`) nor `DeepForagers/AGENTS.md` (`7,144 B ≤ 8 KB`) grows.)*

## Decision Log
| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-17 | Ideate (Item 1) | Record banned phrases in `DESIGN.md` §4 during Stage 1a; add them to `BANNED_CLAIMS` in `tests/fixtures/text-guard.ts` during Stage 2a (`/build`) and verify in §12 | Edit `text-guard.ts` during Stage 1a | `ExperienceId` in `text-guard.ts` requires `RareEpisodeId`/`DiverSpecies` from `ts/types.ts` (doesn't exist in 1a → compile error) and Stage 1 must leave `tests/` untouched. |
| 2026-12-17 | Ideate (Item 2) | **Option A + `/build --all-micro-issues [--limit <N>]` (default `10`):** Keep `needs bigger model` and 2×-failed cards in `plans/fixes/micro/`; redirect to `/dispatch-fixes` only when `local-ok` and `< 2` local failures; support multi-card `/verify-build` and batch `/ship` archive | Dedicated `/handle-micro-fixes` skill; Option B moving unbuilt cards out of `micro/` | Avoids a second build pipeline and L1 `AGENTS.md` bloat while giving a clean, capped sweep command for big-model micro-card backlogs (10s–100s of cards). |
| 2026-12-17 | Ideate (Item 3) | Allow repo-root `AGENTS.md` (server/port & browser-testing rules only) and optional `rules/skills/check-ui.md` in `check-ui/SKILL.md` | Load all `rules/skills/*.md` into `check-ui` | Gives delegated `/check-ui` subagents port & browser-testing rules without exposing source/implementation notes from `ideate.md` or `build.md`. |
| 2026-12-17 | Ideate (Item 4a) | Keep asking before `git branch -d` on `-spec` branches; **remove** the combined *"Spec approved, start implementation"* shortcut from `ideate/SKILL.md` | Auto-delete `-spec` branches; keep combined shortcut | Enforces strict turn separation between spec sign-off and implementation (matches Guardrail #5 no gate-jumping) and keeps one uniform branch-delete rule. |
| 2026-12-17 | Ideate (Item 4b) | Allow multiple micro cards authored in one `/ideate` session to share a single `<YYYYMMDD>-<batch>-spec` branch | One `-spec` branch per micro card | Prevents branch/merge/delete churn when drafting a batch of micro cards together. |
| 2026-12-17 | Ideate (Item 5) | **Dropped (5-B):** Do not add a separate "bug-bag spec" taxonomy to `fix-feature-spec.md` | Document bug-bag specs alongside micro cards | `/build --all-micro-issues` already solves small-fix batching cleanly; larger multi-file work uses standard `plans/fixes/<id>/DESIGN.md`. |
| 2026-12-17 | Ideate (Item 6) | Tighten `scaffold-project/templates/tests/standards-sync.test.ts` archive verdict check to require `/^PASS\b/i` and accept `/check-(code|fixes)` | Leave scaffold template as `doesNotMatch(/AFTER FIXES|FAIL/)` | Prevents `BLOCKED`/`Pending` rows from passing in newly scaffolded repos and supports `/check-fixes` micro-card archives out of the box. |
| 2026-12-17 | 2b Review (`M1`/`M2`/`S1`–`S4`) | Pass explicit built card folders to `/check-code` and `/check-ui --merge [<feature-folder>...]`, commit skipped-card `## Builder notes` as `docs(<id>): builder notes (skipped)` (excluded from verify/archive), accept `Status: Implementation Ready` + skip already-`PASS` cards with deterministic oldest-first ordering, pass `check-ui` Pre-flight #2 for existing `<base-branch>` specs, and check `.at(-1)` + backticks in scaffold `standards-sync.test.ts` | Rely on `git diff` discovering `DESIGN.md` on multi-card branches; leave `## Builder notes` uncommitted | Resolved `/check-code` `M1` (0 built cards discovered because approved `DESIGN.md` already lived on `<base-branch>`) and `M2` (uncommitted builder notes dirtied tree and deadlocked `/verify-build` pre-flight). |

---

## 1. Problem & Root Cause

Post-ship audit of [`plans/fixes/shipped/lifecycle-skills/DESIGN.md`](../lifecycle-skills/DESIGN.md) identified five concrete contradictions and gaps across the two repos:

1. **Stage 1a vs. `tests/` contradiction (`BANNED_CLAIMS`):** `plans/episodes/DESIGN_TEMPLATE.md:69` and `tests/fixtures/text-guard.ts:5-6` instruct Stage 1a to add `Cut`/`Refuted` phrases to `BANNED_CLAIMS` *"in the same change"*. Not only does `/ideate` forbid touching `tests/` during Stage 1, `BANNED_CLAIMS` is typed against `ExperienceId` (`RareEpisodeId` / `DiverSpecies` in `ts/types.ts`), which does not exist for a new episode until Stage 2a — making a Stage 1a edit a TypeScript compile error.
2. **Escalated micro-card deadlock & stale `micro/README.md`:**
   - `skills/build/SKILL.md:14` unconditionally redirects any `plans/fixes/micro/<id>/` folder to `/dispatch-fixes`, while `skills/dispatch-fixes/SKILL.md:15-17` refuses cards that are `Suitability: needs bigger model` or have `≥ 2` local failures — creating a circular refusal deadlock and leaving no batch-sweep mechanism for big-model micro-card backlogs.
   - `plans/fixes/micro/README.md` (which `ideate/SKILL.md:42` instructs card authors to read) still shows per-card `/check-code` rows (`L39`, `L43`, `L50`), *"One card per branch"* (`L46`), and *"main folder ... `/fix-bug`"* (`L90`, contradicting `dispatch-fixes/SKILL.md:22`'s ban on using the main folder).
3. **`check-ui/SKILL.md` excludes `AGENTS.md` and `rules/skills/check-ui.md`:** `check-ui/SKILL.md:14-19,28,127` restricts non-code inputs to `DESIGN.md`, `REQUIREMENTS.md`, `rules/standards/*.md`, and `text-review.md`. A delegated `/check-ui` subagent following that list literally can miss DeepForagers' port isolation (`8124`/`8129`, never `8123`), `?test=true&mockVoice=1`, `#app`'s `data-raf-*` telemetry, and long-press rules.
4. **Combined spec+build shortcut contradicts strict gate separation:** `skills/ideate/SKILL.md:52` includes a combined *"Spec approved, start implementation"* shortcut that collapses spec sign-off and Phase 2a into a single turn (and collides with asking before `git branch -d` on `-spec` branches). Additionally, `ideate/SKILL.md:42` lacks a note allowing a batch of micro cards drafted together to share one `-spec` branch.
5. **Weak archive verdict guard in `scaffold-project`:** `skills/scaffold-project/templates/tests/standards-sync.test.ts:79-83` only checks `result.length > 0` and `doesNotMatch(/AFTER FIXES|FAIL/)` on `/check-code` rows — allowing `BLOCKED` or `Pending` verdicts to pass and rejecting `/check-fixes` rows.

---

## 2. Proposed Fix & Files Touched

### Repo 1 — `DeepForagers` (`$AGENT_HOME/DeepForagers`)

1. **`plans/episodes/DESIGN_TEMPLATE.md`**
   - **Line 69 (§4 Science Claims Table — Banned wording):** Update to: *"When a claim is marked `Cut` or `Refuted` as first worded, record the exact banned phrase(s) in §4 during 1a; Stage 2a (`/build`) adds them to `BANNED_CLAIMS` in `tests/fixtures/text-guard.ts` once the experience ID exists, so it can never reach the screen."*
   - **Line 225 (§12 Verification Record):** Extend the claims verification row to: *"Shipped narration/callouts/telemetry match §4 claims table, and any `Cut`/`Refuted` phrases are added to `BANNED_CLAIMS` in `tests/fixtures/text-guard.ts`."*
2. **`rules/skills/build.md`**
   - **Under `## Episode Stage 2 Additions` (lines 5–8):** Add one bullet: *"**Banned claims guard:** Add any `Cut` or `Refuted` phrases recorded in `DESIGN.md` §4 to `BANNED_CLAIMS` in `tests/fixtures/text-guard.ts`."*
3. **`tests/fixtures/text-guard.ts`** (header comment only, lines 5–6)
   - Update: *"When a design marks a claim Cut or Refuted, the same change adds its phrase here."* → *"Stage 2a (`/build`) adds each experience's `Cut`/`Refuted` phrases here once its `ExperienceId` exists."*
4. **`plans/fixes/micro/README.md`**
   - **Card template `## Review record` (lines 35–43):** Update the code-review row to `` `/check-fixes <batch>` `` (with a parenthetical: *or `/check-code <base-branch> plans/fixes/micro/<id>` if built by a big model*), clarify the `/check-ui` row (*batch run if visible, else `N/A — no visible change`*), and update line 43 to state that `tests/standards-sync.test.ts` checks for a final-`PASS` `/check-fixes` or `/check-code` row.
   - **`## Rules for the builder` (lines 45–51):** Replace *"One card per branch `<YYYYMMDD>-<id>`"* with the batch branch rule (`<YYYYMMDD>-<slug>-batch` in its own worktree via `/dispatch-fixes`, or `<YYYYMMDD>-micro-escalated` via `/build --all-micro-issues`, one commit `fix(<id>): implemented` per card) and update step 5 to reference `/check-fixes <batch>` (or `/verify-build` for big-model cards).
   - **`## Local agent playbook` (lines 89–98):** Replace the stale *"main folder ... `/fix-bug`"* and hardcoded `8124` detached-worktree review paragraphs with concise pointers to `/dispatch-fixes` (isolated batch worktree, never main folder), `/check-fixes <batch-record>` (agent's own port), and `/build --all-micro-issues` (for `needs bigger model` or 2×-failed cards). Preserve `Measure (read-only)`, `Baselines`, `Lessons`, `Test skeleton`, and all historical index tables untouched.

### Repo 2 — `$AGENT_HOME/agents` (`/data/agent-home/agents`)

5. **`skills/build/SKILL.md`**
   - **Step 0.3 (`Micro-Card Redirect`, line 14):** Narrow the redirect so `plans/fixes/micro/<id>/` is redirected to `/dispatch-fixes` **only when `Suitability: local-ok` and `< 2` local `Attempt` failures**; allow single cards marked `Suitability: needs bigger model` or with `≥ 2` local failures through `/build` normally.
   - **Add `Batch Mode: /build --all-micro-issues [--limit <N>]`:**
     - Default `--limit` is `10` (prevents context degradation and giant review diffs when 10s–100s of cards exist).
     - Scan `plans/fixes/micro/*/DESIGN.md` and select **only** cards where `Status: Approved` **and** (`Suitability: needs bigger model` **or** `≥ 2` local `Attempt` failures). Explicitly skip `Exploring`, `Needs decision`, `Parked`, `Implemented`, and `local-ok` (`< 2` failures) cards.
     - Order 2×-failed cards first, then oldest `needs bigger model` cards; take up to `N` and note any remaining count for a follow-up sweep.
     - Print the eligible batch table (`# | Card | Escalation reason | Visible UI? | Allowed files`) plus skipped counts and wait for a quick confirmation before writing code.
     - Cut **one** dev branch (`<YYYYMMDD>-micro-escalated`, or `<YYYYMMDD>-micro-escalated-<k>` if one already exists today) from `<YYYYMMDD>`.
     - For each card in order: write the failing test first (confirming it fails for the stated reason), make the smallest fix in `Allowed files`, verify its acceptance commands (`npm run typecheck && npm run build && npm test`), and commit cleanly as `fix(<id>): implemented`. If a card hits a stop-and-ask trigger, leave production files clean for that card, record `## Builder notes` in its `DESIGN.md` (not committed as implemented), skip it, and report it at handoff.
     - Hand off the branch to `/verify-build` (noting in Hard Boundaries that per-card commits in `--all-micro-issues` mode are the one exception to single-spec no-commit-in-`build`).
6. **`skills/verify-build/SKILL.md`**
   - **Steps 1, 2, 3, and 5:** Add concise multi-card branch handling for `/build --all-micro-issues`:
     - Step 1: If the dev branch already has clean per-card commits from `/build --all-micro-issues` and `git status --porcelain` is clean, skip creating a redundant checkpoint commit.
     - Step 2 & 3: Run one `/check-code <base-branch>` covering the full branch diff, and if any built card touched shipped files, run one `/check-ui --merge <base-branch> <live-url>` covering all visible cards (or record `N/A — nothing shipped changed` on non-visible cards).
     - Step 5: Write the final `PASS` `/check-code` (and `/check-ui` or `N/A`) rows into each built card's `DESIGN.md` `## Review record` before committing the review-row update.
7. **`skills/ship/SKILL.md`**
   - **Mode A (lines 14–25):** Support passing multiple verified micro-card folders or a finished batch (e.g., *"Verified, archive the batch"* / `/ship archive <batch-or-card-list>`): verify prerequisites on every card in the batch (clean tree, final-`PASS` `/check-code` or `/check-fixes` row, `/check-ui` `PASS` or `N/A`), `git mv` every verified card from `plans/fixes/micro/<id>` to `plans/fixes/shipped/<id>`, mark `Status: Implemented`, run `npm test`, and commit once as `chore(micro): archive <batch-or-ids>` before merging the dev branch into `<YYYYMMDD>` and asking before `git branch -d`.
8. **`skills/check-ui/SKILL.md`**
   - **Allowed inputs (lines 14–19), Pre-flight #3 (line 28), and Merge mode #1 (line 127):** Add repo-root `AGENTS.md` (operational local-server/port and browser-testing rules only) and optional `rules/skills/check-ui.md` (if present) to the allowed non-code documents, noting to skip any source file names or implementation notes just as with `DESIGN.md`. Do **not** include other `rules/skills/*.md` files.
9. **`skills/ideate/SKILL.md`**
   - **Mode 4 step 2 (line 42):** Add a 1-line note that multiple micro cards authored in one `/ideate` session share a single `<YYYYMMDD>-<batch>-spec` branch (merged into `<YYYYMMDD>` on `"Spec approved"`, still asking before `git branch -d`).
   - **Sign-Off Rules (`Final spec merge & handoff`, line 52):** **Remove** the combined *"Spec approved, start implementation"* sentence and state explicitly: *"Always stop after the spec commit, day-branch merge, and branch-delete prompt — never combine spec approval and implementation in one turn. Wait for a separate explicit implementation turn (e.g. `/build` or 'let's build this now') before loading `/build`."*
10. **`skills/scaffold-project/templates/tests/standards-sync.test.ts`**
    - **Lines 79–84:** Match DeepForagers' archive guard (`standards-sync.test.ts:161-174`): accept `` /^\|\s*`\/check-(code|fixes)\b/ ``, strip `*` markdown formatting from the result cell, assert `/^PASS\b/i`, and assert `doesNotMatch(/AFTER FIXES|FAIL/i)` so `BLOCKED` and `Pending` fail cleanly.

---

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — process, skills, templates, and test comments/guards only; no UI, routing, or runtime state touched.`

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no visual, simulation, or runtime standards behavior changed; all rules/standards/*.md remain untouched.`

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `DeepForagers`: `npm run typecheck && npm run build && npm test` | PASS | 2026-12-17 | `525/525` tests passing (`80` suites, `0` failures), including `standards-sync.test.ts` and `runtime-text.test.ts` |
| `scaffold-project`: fresh `scaffold.mjs` smoke test in `/tmp` | PASS | 2026-12-17 | Baseline `8/8` green; synthetic `BLOCKED` archive verdict failed; appended re-check `` `PASS` `` `/check-fixes` row passed (`8/8`); `/tmp/scaffold-smoke-test` cleaned up |
| Size budget check (`wc -c`) | PASS | 2026-12-17 | `$AGENT_HOME/agents/AGENTS.md` = `6,939 B` (`≤ 7 KB`, unchanged); `DeepForagers/AGENTS.md` = `7,144 B` (`≤ 8 KB`, unchanged) |
| Local checkpoint commits (both repos) | PASS | 2026-12-17 | Clean trees: `DeepForagers` `74f17e4` → `cb5092b`; `$AGENT_HOME/agents` `3369f4d` → `cdffbb5` |
| `/check-code 20261217 plans/fixes/lifecycle-polish` | PASS | 2026-12-17 | Reviewed `74f17e4`, `agents@3369f4d`, fixes verified at `cb5092b`, `agents@cdffbb5`; deferred: `N3` (`scaffold-project/SKILL.md:56` `/check-fixes` mention), `N4` (`agents/AGENTS.md:22,62` `local-ok` qualifier) |
| `/check-ui` | `N/A — nothing shipped changed` | 2026-12-17 | Docs, skills, templates, and test guards only |
