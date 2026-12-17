# Fix Spec: Lifecycle Skills & Rule Slimming (`lifecycle-skills`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-17 | "spec approved" — committed as `spec(lifecycle-skills): approved` |
| 2a — Build & Polish | Complete | 2026-12-17 | Implemented across both repos; Harmony Audit PASS; 525/525 DF tests + 8/8 scaffold smoke tests PASS |
| Addendum A | Approved & Applied | 2026-12-17 | Claude post-2a review; Decisions 1–3 locked (`Option A` × 3); "yes please" |
| 2b — Checkpoint & Review | PASS | 2026-12-17 | Checkpoints: `8e057c0` (`agents@ea2a9d7`); fixes verified at `aefc98e` (`agents@90842ca`); `/check-code` PASS, `/check-ui` N/A |
| Archived | Implemented | 2026-12-17 | "ok senor /ship it" — archived to `plans/fixes/shipped/lifecycle-skills/` |

- **Track:** `Process / Tooling` (`Track A` and `Track B` both `N/A — process, skills, rules, and sync tests only; nothing shipped to the browser changes`)
- **Repos touched:**
  1. `$AGENT_HOME/agents` (`/data/agent-home/agents`) — global rules (`AGENTS.md`), 4 new global skills (`ideate`, `build`, `verify-build`, `ship`), updated `scaffold-project` skill & template.
  2. `DeepForagers` (`$AGENT_HOME/DeepForagers`) — slimmed `AGENTS.md`, `CLAUDE.md` (`@AGENTS.md`), new `rules/skills/{ideate,build,verify-build,ship}.md`, updated `tests/standards-sync.test.ts`.
  *(Separate local commits in each repo; one unified Harmony Review across both.)*

---

## 1. Problem & Root Cause

1. **Silent truncation of `DeepForagers/AGENTS.md`:**
   - `DeepForagers/AGENTS.md` has grown to **31,702 bytes** (138 lines).
   - Antigravity's rule loader (observed in system prompt `<RULE[...AGENTS.md]>` injection on 2026-12-17, showing `<truncated 7976 bytes>` after line 102; exact UTF-8 byte counts measured via `wc -c` / Python `rb`) kept lines 1–102 (**23,726 bytes**) and silently truncated the last **7,976 bytes** (lines 103–138, 25% of the file).
   - The truncated tail contains **critical always-on operational rules**: all of `Technical Standards (rules/standards/)` (4,261 B), `Local Servers` ports `8124`/`8129`/`8123` + the *"Don't use `npm run stop`"* warning (439 B), `Mandatory Pre-Ship Verification` + browser testing rules (2,435 B), and `Weekly / Late Review` pointers (841 B).
   - Cause: procedural step-by-step runbooks at the top of `AGENTS.md` (Stage 1: 12,529 B; Fixes & Features: 4,612 B; Archival Gate: 3,064 B; Sign-Off/Stage 2: 3,061 B = **23,266 B**) push project-wide rules past the cutoff.
2. **Duplication & drift across global rules, `AGENTS.md`, and `scaffold-project`:**
   - `$AGENT_HOME/agents/AGENTS.md` (**15,070 bytes**) duplicates Phase 1 / 2a / 2b / `/check-code` / `/check-ui` retry caps / archival / merge-gate procedures that are repeated again in `DeepForagers/AGENTS.md` and `scaffold-project/templates/AGENTS.md`.
   - Every turn pays the context cost of all procedures (ideation, build, review, archival, merge gate) even when only one stage is active.
   - Subtle cross-layer conflicts have already crept in (e.g., global §1/§3 `npm run stop` vs. DeepForagers' *"never run `npm run stop`"*; global §8 Playwright fake-mic capture vs. DeepForagers' *"never attempt real `getUserMedia`, use `?test=true&mockVoice=1`"*).

---

## 2. Proposed Fix & Architecture

### 2.1 Four-Layer Architecture (Single-Owner Rule)

Every rule lives in **exactly one** layer. Lower layers never copy-paste higher layers.

| Layer | Owns (and nothing else) | Target Budget | Location |
| :--- | :--- | :--- | :--- |
| **L1 — Global Always-On Rules** | Universal guardrails (Default to Ideation + casual-mention ask rule, **Confirm Before Modifying Files** replacing the old loose Direct-Task Exemption), project defaults (§1–§4), standard layout & `AGENT_HOME`, daily branch naming rhythm, commit attribution, 4-skill router, explicit-override rule | `≤ 7 KB` (down from 15.1 KB) | `$AGENT_HOME/agents/AGENTS.md` |
| **L2 — Global Lifecycle Skills** | Project-agnostic step-by-step runbooks (`ideate`, `build`, `verify-build`, `ship`) + updated `scaffold-project`. Each starts with Step 0: *"If `rules/skills/<skill-name>.md` exists in the repo, read it and apply its project-specific rules."* | On-demand only | `$AGENT_HOME/agents/skills/{ideate,build,verify-build,ship}/` |
| **L3 — Project Always-On Rules** | DeepForagers-only always-on rules: thin guardrail pointer, 4-skill + micro-card router, `rules/standards/` index + Living Directory Rule, Local Servers (`8124`/`8129`/`8123`/`8125` + explicit `npm run stop` override), Browser Testing Rules (aligned with `check-ui/SKILL.md` fake-media recipe + `?test=true&mockVoice=1`, long-press, `data-raf-*`), pointers to `rules/skills/*.md` | `≤ 8 KB` (down from 31.7 KB) | `DeepForagers/AGENTS.md` |
| **L4 — Project Skill Addenda** | DeepForagers-only stage rules loaded **only** when the corresponding global skill runs (`ideate.md`, `build.md`, `verify-build.md`, `ship.md`) | On-demand only | `DeepForagers/rules/skills/*.md` |

### 2.2 Global Guardrail Additions & Explicit-Override Convention

#### Confirm Before Modifying Files (L1 Global Rule — replaces old Direct-Task Exemption)
> Before creating, editing, or deleting any file, state what you plan to change and wait for agreement — **except**:
> - a direct, specific request to edit a named file (e.g. *"fix the typo in `README.md` line 12"*), which counts as agreement (do it and state what changed), or
> - an authorized write step of an active skill: `build` (after *"Start implementation"* / *"Implement `<slug>`"* / `/build`), `ideate` (after *"store as exploration"*, *"write the spec"*, or gate sign-off), `verify-build` (2b Must-Fix / review-row edits), or `ship` (after *"Verified, archive it"* / *"Verified, archive the fix"* — still asks before deleting the dev branch).
>
> Never treat half-formed, ambiguous, or exploratory remarks as permission to write a spec or edit files.

#### Conflict & Explicit-Override Convention (Enforced in L1 & Checked in Harmony Review)
- No layer may silently contradict another layer.
- Whenever a project rule (L3 or L4) intentionally overrides a global rule (L1 or L2), it **must** be agreed with the user when created and tagged explicitly in-place:
  `> **Overrides <global rule / skill section>:** <reason>.`
- Confirmed intentional overrides in DeepForagers (user-approved 2026-12-17):
  1. **Local server stop (`AGENTS.md`):** `**Overrides global §1/§3 stop command:** Agents never run npm run stop in DeepForagers because it kills all dist-servers on the machine (including Vijay's :8123 and sibling agents); stop only your own port with fuser -k <port>/tcp.`
  *(Note: The earlier voice/mic override tag was dropped in Addendum A M1 — DeepForagers now agrees directly with `check-ui/SKILL.md`'s Dec 16 Playwright fake-media recipe alongside `?test=true&mockVoice=1`.)*

### 2.3 Exact Contracts for the 4 New Global Skills

#### 1. `ideate` (`$AGENT_HOME/agents/skills/ideate/`)
- **Files:** `SKILL.md` (lean core sparring + routing + resume/park rules) + `references/fix-feature-spec.md` + `references/episode-spec.md` (loaded via progressive disclosure *only* when crystallizing into a formal spec).
- **Entry:**
  - Explicit `/ideate ...` loads immediately.
  - Casual mention (*"What if..."*, *"Can we..."*) is caught by the L1 guardrail: answer briefly read-only without touching production code and ask *"Want to start `/ideate` for this, or just a quick question?"* — load `ideate` only if the user says yes.
- **Step 0:** If `rules/skills/ideate.md` exists in the repo, read it.
- **Four natural modes inside one continuous conversation (user never repeats `/ideate`):**
  1. **Spar (chat-only, zero files created):** Act as a science/engineering sparring partner (strongest counter-argument, myths/distortions, complexity pushback, edge cases). Read codebase read-only if helpful.
  2. **Store as exploration** (triggered by *"store our current idea as an exploration"* / *"park this"*): Cut `<YYYYMMDD>-<slug>-spec` from the day branch (`YYYYMMDD`) if not already on it (warn if on an unrelated dev branch). Write a concise `plans/<tree>/<slug>/EXPLORATION.md` (idea summary, settled decisions, rejected paths, open questions). **Zero tests or heavy compliance checks.** Commit `explore(<slug>): park notes` on `<YYYYMMDD>-<slug>-spec`, merge into the day branch (stop on conflict), and ask before `git branch -d`.
  3. **Resume** (triggered by *"pick up `<slug>`"* or *"read yesterday's session logs and catch up"*):
     - *Tier 1 (preferred):* Check `plans/<tree>/<slug>/EXPLORATION.md` or in-progress `DESIGN.md` and resume from it.
     - *Tier 2 (fallback when nothing was parked):* Locate the recent session transcript (Antigravity `ListConversations` + `brain/<id>/.system_generated/logs/transcript.jsonl`; Claude `~/.claude/projects/...`), summarize settled decisions & open questions in ~5 bullets, confirm it's the right thread, and continue.
  4. **Crystallize to spec** (triggered by *"let's put this in writing for `<tree>/<slug>`"*): Cut `<YYYYMMDD>-<slug>-spec` from the day branch (`YYYYMMDD`) if not already on it (unless the user explicitly names another branch). Load the matching reference (`references/fix-feature-spec.md` or `references/episode-spec.md`, plus `rules/skills/ideate.md` episode rules if targeting `plans/episodes/`). Route cleanly across `episodes/` (3 gated sub-steps `1a → 1b → 1c`, hard-stop at each gate), `features/` / `fixes/` (single gate from `FIX_TEMPLATE.md` with Track A/B checklists), or `fixes/micro/` (micro card format). Fold in & remove `EXPLORATION.md` if one existed. On *"Spec approved"*, mark `Implementation Ready` / `Approved`, commit locally (`spec(<id>): approved` or `<slug>: 1c approved`), if on `<YYYYMMDD>-<slug>-spec` merge into the day branch (stop on conflict; if on a user-named branch, stay on it and skip merge/delete), ask before `git branch -d`, summarize finalized Phase 1 docs, and **stop** — handing off to `/build` (or `/dispatch-fixes` for micro cards) when the user is ready.

#### 2. `build` (`$AGENT_HOME/agents/skills/build/`)
- **Files:** `SKILL.md`
- **Step 0 — Hard Preconditions:**
  - Read `rules/skills/build.md` if present.
  - Verify the target `DESIGN.md` exists and is **fully complete & signed off** (`Approved` / `Implementation Ready`, with `spec(<id>): approved` or `<slug>: 1c approved` recorded). If only `EXPLORATION.md` or an `Exploring` draft exists, **refuse and stop** — direct the user back to `/ideate`.
  - If the target is under `plans/fixes/micro/<id>/`, **refuse and redirect** to `/dispatch-fixes` (never spend big-model build turns on a micro card).
  - **Build Branch:** If not already on `<YYYYMMDD>-<slug>`, cut `<YYYYMMDD>-<slug>` from the current day branch (`YYYYMMDD`) even in the same session after a spec merge (merge an unmerged final `-spec` branch first, or refuse if not final; if the user explicitly names another branch, confirm and use it).
- **Phase 2a — Build & Live Polish:**
  - Implement per `DESIGN.md` (zero silent deviations; update `REQUIREMENTS.md` and `plans/episodes/ideas.md` where applicable).
  - Run `npm run typecheck && npm run build && npm test` plus any project-specific checks in `rules/skills/build.md` (e.g., `npm run text-review`, `tests/ui/smoke.ui.ts` Beat 1 contract cases).
  - Live polish loop with the user: on requested tweaks, **update `DESIGN.md` first and log the change in the Decision Log (date, decision, why)** (zero spec drift), rebuild, and re-test.
  - **Hard boundary:** Do **not** create the final checkpoint commit or run `/check-code` / `/check-ui` inside `build`.
  - Handoff: for non-visual/low-UI fixes, offer immediate handoff into `/verify-build`; for features/episodes/UI fixes, wait for *"2a approved"* or *"Ready for review"* → then invoke `/verify-build`.

#### 3. `verify-build` (`$AGENT_HOME/agents/skills/verify-build/`)
- **Files:** `SKILL.md`
- **Role:** Thin **Phase 2b orchestrator** over existing global `/check-code` and `/check-ui` (never copies their internal checklists).
- **Step 0:** Read `rules/skills/verify-build.md` if present.
- **Steps:**
  1. Ensure `npm run typecheck && npm run build && npm test` (and any project browser smoke check) are green, then create the clean local checkpoint commit (`fix(<id>): implemented`, `feat(<id>): implemented`, or `<slug>: stage 2 implemented` — never push).
  2. Run `/check-code <base-branch> <feature-folder>` (always). Print planned check list before execution and full structured status report at the end.
  3. Run `/check-ui <feature-folder> <base-branch> <live-url>` (default `--interactive=true`, pausing for approval after printing List 1 & List 2) whenever shipped files changed; record `N/A — nothing shipped changed` otherwise.
  4. **Must-Fix resolution & retry caps:**
     - `PASS AFTER FIXES` and `BLOCKED` are not passes; resolve and re-check naming the reviewed commit.
     - `/check-code`: re-check until `PASS`; if the same Must-Fix fails twice, stop and report what was tried, observed, and root cause (or "cause unknown") so the user decides on a third attempt.
     - `/check-ui`: stop after two re-checks and hand open Must-Fixes to the user as live-site repros; user-accepted/deferred items go to `plans/fixes/ui-issues/<YYYYMMDD>/report.md` (`PASS (<user> accepted: ...)` counts as a pass).
  5. Record review rows in `DESIGN.md` (commit reviewed, verdict, deferred items) and tick verified Standards Compliance checkboxes.
  6. Run any project post-pass follow-up from `rules/skills/verify-build.md` (e.g., asking whether newly observed fragile flows should be added to `tests/ui/smoke.ui.ts`).
  7. End cleanly at **"2b PASS — ready for `/ship` when you say *'Verified, archive it'*."** Never auto-archive.

#### 4. `ship` (`$AGENT_HOME/agents/skills/ship/`)
- **Files:** `SKILL.md`
- **Step 0:** Read `rules/skills/ship.md` if present.
- **Mode A — Archive & Merge Dev Branch** (triggered ONLY on explicit *"Verified, archive it"* / *"Verified, archive the fix"* / `/ship archive <path>`):
  1. **Verify prerequisites:** clean git tree, `DESIGN.md` review rows read final `PASS` (or accepted-pass), Standards Compliance checkboxes ticked or `N/A`, claims matched. Stop if anything is missing.
  2. **Archive:** `git mv plans/<tree>/<slug> plans/<tree>/shipped/<slug>`, set `Status: Implemented`, run project archival updates from `rules/skills/ship.md` (e.g., `ideas.md` → `shipped/ideas.md`, `REQUIREMENTS.md`, `npm test` / `standards-sync.test.ts`), and commit locally (`chore(<slug>): archive`).
  3. **Merge dev branch → daily branch:** If currently on a dev branch (`<YYYYMMDD>-<slug>`), switch to the daily branch (`<YYYYMMDD>`) and merge `<YYYYMMDD>-<slug>` into it. If any merge conflict occurs, stop immediately and report — do not force-resolve or delete the dev branch. *(If already on the daily branch, note that and skip merge/delete.)*
  4. **Optional branch cleanup:** Ask the user *"May I delete `<YYYYMMDD>-<slug>`?"* If yes, run `git branch -d <YYYYMMDD>-<slug>` (safe delete only, never `-D`) and stay on the daily branch. Never push without explicit user OK.
  *(Also documents the abandoned / won't-fix path: `git mv plans/<tree>/<slug> plans/<tree>/abandoned/<slug>` on explicit user instruction.)*
- **Mode B — Day-Branch Merge Gate** (`/ship merge-gate <live-url>`, run on the daily branch before merging into `main`):
  1. Delete every build-output folder listed in `.gitignore` (`dist/`, `dist-server/`, `dist-test/`, etc.) — never delete `node_modules/` or source files.
  2. Run `npm run typecheck && npm run build && npm test` plus any project gate command from `rules/skills/ship.md` (e.g., `npm run test:ui`).
  3. If shipped files changed vs. `main`, run `/check-ui --merge main <live-url>` on that clean build.
  4. Report commit tested, pass/fail counts, and `/check-ui` verdict. Never merge into `main` yourself — merging into `main` is always the user's to approve and perform. Verify merge status via `git merge-base --is-ancestor`, never from notes.

---

### 2.4 Rule Ownership Matrix (Zero-Duplication Map)

| Existing Rule / Concept | Old Home(s) (Duplicated) | New Single Owner |
| :--- | :--- | :--- |
| Default to Ideation + casual-mention ask + **Confirm Before Modifying Files** (replaces old Direct-Task Exemption) | Global `AGENTS.md` + DF `AGENTS.md` + `scaffold` | **L1** `$AGENT_HOME/agents/AGENTS.md` |
| Web App Architecture, `REQUIREMENTS.md`, `README.md`, `API.md` (§1–§4) | Global `AGENTS.md` | **L1** `$AGENT_HOME/agents/AGENTS.md` |
| Standard `plans/` & `rules/` layout + `AGENT_HOME` + shared-skills rule | Global `AGENTS.md` + DF `AGENTS.md` + `scaffold` | **L1** `$AGENT_HOME/agents/AGENTS.md` |
| Daily branch naming (`YYYYMMDD`, `<YYYYMMDD>-<slug>`) + Commit Attribution | Global `AGENTS.md` | **L1** `$AGENT_HOME/agents/AGENTS.md` |
| 4-skill router + explicit-override convention | *(new)* | **L1** `$AGENT_HOME/agents/AGENTS.md` |
| Ideation Partner (sparring), `EXPLORATION.md`, transcript fallback, 1a/1b/1c generic flow (incl. Claims & Sources + adversarial check + Standards Compliance), Fix/Feature Track A/B spec gate, canonical sign-off phrases | Global §5/§6/§8 + DF `AGENTS.md` + `scaffold` | **L2** `skills/ideate/` (`SKILL.md` + `references/`) |
| Phase 2a build/polish, spec-first updates, micro-card redirect | Global §8 + DF `AGENTS.md` + `scaffold` | **L2** `skills/build/SKILL.md` |
| Phase 2b checkpoint, `/check-code` & `/check-ui` orchestration, retry caps, `ui-issues` deferral, review rows | Global §8 + DF `AGENTS.md` + `scaffold` | **L2** `skills/verify-build/SKILL.md` |
| Archival gate, dev→daily merge + optional branch delete, day-branch merge gate | Global §6/§8/§9 + DF `AGENTS.md` + `scaffold` | **L2** `skills/ship/SKILL.md` |
| `rules/standards/` index + Living Directory Rule, Local Servers (`8124`/`8129`/`8123`/`8125` + no `npm run stop`), Browser Testing Rules (`?test=true&mockVoice=1`, long-press, `data-raf-*`), Weekly/Late review pointers, `rules/skills/*.md` index | DF `AGENTS.md` *(previously truncated!)* | **L3** `DeepForagers/AGENTS.md` |
| DeepForagers episode Stage 1 (`storyboard.svg`, `preview-base.html` DeepForagers modes, `1.3 words/s` narration timing, Copy Deck §10b, pinned exemplars, context-safe reading rules) | DF `AGENTS.md` (12.5 KB) | **L4** `DeepForagers/rules/skills/ideate.md` |
| DeepForagers Stage 2 (`audio/narration/`, `npm run text-review`, Beat 1 `smoke.ui.ts`, DF test suites) | DF `AGENTS.md` | **L4** `DeepForagers/rules/skills/build.md` |
| DeepForagers Phase 2b Beat 2 smoke-test habit | DF `AGENTS.md` *(previously truncated!)* | **L4** `DeepForagers/rules/skills/verify-build.md` |
| DeepForagers day-branch merge gate `npm run test:ui` | DF `AGENTS.md` | **L4** `DeepForagers/rules/skills/ship.md` |

---

### 2.5 Exact Files Touched

**Repo 1 — `$AGENT_HOME/agents` (`/data/agent-home/agents`):**
- Modify: `AGENTS.md` (slim from 15.1 KB → `≤ 7 KB`, remove duplicated runbooks, add casual-mention ideation + sparring rule, **Confirm Before Modifying Files** with narrow named-file clause, Approvals guardrail, session-start `AGENTS.md`/`CLAUDE.md` rule, 4-skill router, `<YYYYMMDD>-<slug>-spec` / `<YYYYMMDD>-<slug>` branch rhythm, and explicit-override convention)
- Create: `skills/ideate/SKILL.md`, `skills/ideate/references/fix-feature-spec.md`, `skills/ideate/references/episode-spec.md`
- Create: `skills/build/SKILL.md`
- Create: `skills/verify-build/SKILL.md`
- Create: `skills/ship/SKILL.md`
- Modify: `skills/check-code/SKILL.md`, `skills/check-feature/SKILL.md`, `skills/check-fixes/SKILL.md`, `skills/check-weekly/SKILL.md` (add 1-line `rules/skills/*.md` enforcement rule per Addendum A S1)
- Modify/Create: `skills/scaffold-project/SKILL.md`, `skills/scaffold-project/templates/AGENTS.md`, `skills/scaffold-project/templates/CLAUDE.md` (`@AGENTS.md`), and `skills/scaffold-project/templates/plans/episodes/preview-base.html` (slim template to match L3 pattern; verify `scaffold-project/templates/tests/standards-sync.test.ts` stays green)

**Repo 2 — `DeepForagers` (`$AGENT_HOME/DeepForagers`):**
- Modify: `AGENTS.md` (slim from 31.7 KB → `≤ 8 KB`; keep `rules/standards/*`, `/check-code`, `/check-ui`, `plans/fixes/FIX_TEMPLATE.md`, Local Servers with explicit override tag, Browser Testing Rules aligned with `check-ui/SKILL.md`, `rules/skills/*.md` index)
- Create: `CLAUDE.md` (`@AGENTS.md` native import for Claude Code per Addendum A M6)
- Create: `rules/skills/ideate.md`
- Create: `rules/skills/build.md`
- Create: `rules/skills/verify-build.md`
- Create: `rules/skills/ship.md`
- Modify: `tests/standards-sync.test.ts`:
  - Update the pinned-exemplar check (L181–L191) to verify the 3 exemplars in `rules/skills/ideate.md` (instead of `AGENTS.md`).
  - Add guards asserting `AGENTS.md` stays `≤ 12,000` bytes (well below the ~24 KB truncation cliff), dynamically scanning all `rules/skills/*.md` files & `AGENTS.md` links, and verifying `CLAUDE.md` imports `@AGENTS.md`.

---

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — tooling, skills, rules, and sync-test change only; no UI, routing, or runtime state touched.`

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no visual, simulation, or runtime standards behavior changed; all existing rules/standards/*.md remain intact and visible in AGENTS.md.`

---

## 4. Comprehensive Harmony Review & Verification Plan

Because this change restructures rules across two repos and 4 layers, Phase 2a/2b includes a dedicated **Cross-Layer Harmony Audit** before sign-off:

1. **Zero-duplication audit:** Verify every row in §2.4's Rule Ownership Matrix appears in its single assigned home and is **not** restated as a procedure in any other layer.
2. **Zero-conflict & explicit-override audit:** Cross-check every rule pair across L1 ↔ L2 ↔ L3 ↔ L4 and existing skills (`check-code`, `check-ui`, `dispatch-fixes`, `check-fixes`, `scaffold-project`). Every intentional conflict must carry an explicit `**Overrides ...:** <reason>` tag approved by the user; any unintentional conflict is resolved before checkpointing.
3. **Size & truncation budget check:**
   - `DeepForagers/AGENTS.md` ≤ 8 KB (measured with `wc -c`)
   - `$AGENT_HOME/agents/AGENTS.md` ≤ 7 KB (measured with `wc -c`)
   - `scaffold-project/templates/AGENTS.md` ≤ 4 KB
4. **Automated tests:**
   - In `DeepForagers`: `npm run typecheck && npm run build && npm test` (including updated `tests/standards-sync.test.ts`).
   - For `scaffold-project`: dry-run `scaffold.mjs` into `/tmp/scaffold-smoke-test` (and delete after) verifying `npm install && npm run typecheck && npm run build && npm test` passes on a freshly scaffolded project!

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Harmony Audit (dedup + conflict/override + size budget) | PASS | 2026-12-17 | Independent subagent audit + re-check: 0 Must-Fix, 0 silent conflicts, 1 explicit override tagged (after Addendum A M1 dropped voice override), all budgets green |
| `DeepForagers`: `npm run typecheck && npm run build && npm test` | PASS | 2026-12-17 | 525/525 tests passing (0 fail), incl. `AGENTS.md ≤ 12 KB`, dynamic `rules/skills/*.md`, and `CLAUDE.md` guards |
| `scaffold-project`: fresh scaffold smoke test in `/tmp` | PASS | 2026-12-17 | Post-Addendum A run: 26 files incl. `CLAUDE.md`, 8/8 tests passing (cleaned up `/tmp/scaffold-smoke-test`) |
| Local checkpoint commits (both repos) | PASS | 2026-12-17 | DeepForagers `8e057c0` + `agents@ea2a9d7` (clean git trees) |
| `/check-code 20261217 plans/fixes/lifecycle-skills` | PASS | 2026-12-17 | Reviewed 8e057c0, agents@ea2a9d7; fixes verified at aefc98e, agents@90842ca; deferred: none |
| `/check-ui` | `N/A — nothing shipped changed` | 2026-12-17 | Docs/skills/tests only |
| Addendum A: M1–M6 applied (or closed by G-check evidence) | PASS | 2026-12-17 | M1, M2, M6 applied; M3 closed by G3, M4 closed by ship/SKILL.md, M5 closed by G9 |
| Addendum A: S1–S5 + GS1–GS8 applied or logged | PASS | 2026-12-17 | S1, S2, GS1–GS4, GS6–GS8 applied; S3/S4/GS5 verified closed; S5 (`plans/tooling/`) logged as follow-up |
| Addendum A: G1–G9 grep output recorded | PASS | 2026-12-17 | Recorded verbatim in §6 below |
| Sizes re-measured after Addendum A (DF `≤ 8 KB`, global `≤ 7 KB`) | PASS | 2026-12-17 | Global `AGENTS.md`: `6,939 B` (`≤ 7 KB`); DeepForagers `AGENTS.md`: `7,144 B` (`≤ 8 KB`); scaffold template: `1,554 B` (`≤ 4 KB`) |

---

## 6. Addendum A — Post-2a Review Fixes (Claude Review, 2026-12-17)

### Decision Log
| Date | Gate | Decision | Rejected Alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-17 | Addendum A (S4) | Record `opencode: 8125` in `DeepForagers/AGENTS.md` Local Servers | Omit opencode port | Confirmed by Vijay on 2026-12-17; matches `dispatch-fixes/SKILL.md:47`. |
| 2026-12-17 | Addendum A (ship) | `ship` Mode A archives, merges dev → daily branch automatically (stop on conflict), and asks before `git branch -d` | Ask before merging dev → daily | Explicitly requested by Vijay in Decision #2 (*"archive the slug, merge the dev branch to daily branch and optionally ask me if the dev branch can be deleted"*). |
| 2026-12-17 | Addendum A (S2/GS8) | All ideation writes (`EXPLORATION.md` and `DESIGN.md`) go on `<YYYYMMDD>-<slug>-spec`, auto-merge into day branch on park/final sign-off (stop on conflict), ask before `git branch -d`; `build` always cuts `<YYYYMMDD>-<slug>` from current day branch | Direct exploration commits on day branch | One uniform branch rule for every `ideate` write; day branch stays a pure integration branch. |
| 2026-12-17 | Addendum A (GS6) | Add narrow named-file direct-edit clause to L1 Guardrail #2 | Keep strict confirmation for every single-line typo | Avoids extra round-trips on unambiguous named-file housekeeping while still blocking half-formed/ambiguous remarks from triggering spec or code writes. |
| 2026-12-17 | Addendum A (S5) | Defer `plans/tooling/` to its own follow-up spec after `lifecycle-skills` ships | Add `plans/tooling/` to `ideate` before folder & sync-test support exist | Keeps this branch aligned with the current 3-tree layout (`episodes/`, `features/`, `fixes/`) enforced by `standards-sync.test.ts` and `scaffold-project`. |

### Addendum A Item Disposition
- **M1 (Applied):** Dropped `**Overrides global check-ui fake-mic rule:**` in `DeepForagers/AGENTS.md`; aligned directly with `check-ui/SKILL.md`'s Playwright + Chrome fake-media recipe (`PASS (simulated input)` + real-phone row stays with Vijay) alongside `?test=true&mockVoice=1` (single owner of Chrome flags stays in `check-ui/SKILL.md`).
- **M2 (Applied without duplication):** Restored `"never a 1,000+ line production-engine clone"`, `"one standalone file with no dependencies"`, and first-1b `preview-base.html` lifecycle in L2 `ideate/references/episode-spec.md`; restored context-safe rationale, `1b` `preview-base.html` reminder, and full untouched-paths reference (`+ audio/narration/`) in L4 `rules/skills/ideate.md`.
- **M3 (Closed by G3):** `skills/ideate/references/episode-spec.md:17-24,33` already owns Claims & Sources, adversarial refutation pass, and Standards Compliance; updated §2.4 matrix to credit L2.
- **M4 (Closed):** Global `ship/SKILL.md` Mode A already covers Science Claims match, `ideas.md` → `shipped/ideas.md`, and `standards-sync.test.ts`.
- **M5 (Closed by G9):** All 4 micro-card clauses live in their single owners (`plans/fixes/micro/README.md:3`, `dispatch-fixes/SKILL.md:14,17`, `check-fixes/SKILL.md:42-43`, `ideate/SKILL.md:40`).
- **M6 (Applied):** Added L1 Guardrail #6 (read repo root `AGENTS.md` and `CLAUDE.md` at session start), created `DeepForagers/CLAUDE.md` (`@AGENTS.md`), and added `templates/CLAUDE.md` to `scaffold-project`.
- **S1 & GS3 (Applied):** Added the 1-line `rules/skills/*.md` enforcement rule to `check-code`, `check-feature`, `check-weekly`, `check-fixes`, and `verify-build`.
- **S2 & GS8 (Applied):** Added `<YYYYMMDD>-<slug>-spec` and `<YYYYMMDD>-<slug>` branch flow to L1 §6, `ideate/SKILL.md`, `ideate/references/*`, and `build/SKILL.md`.
- **S3, S4, GS5 (Closed):** Confirmed present in `build/SKILL.md` step 3, Decision Log (`opencode: 8125`), and `scaffold-project/templates/`.
- **S5 (Logged):** Follow-up for `plans/tooling/` recorded in Decision Log.
- **GS1, GS2, GS4, GS6, GS7 (Applied):** Added L1 Guardrail #5 (`Approvals`), Decision Log updates on `build` live-polish, non-standard branch confirmation in `build`, narrow named-file clause in L1 Guardrail #2, and casual sparring counter-argument in L1 Guardrail #1.

### Section G Check Evidence (2026-12-17)
- **G1 (`meaning|gate-jump|ambiguous` in global `AGENTS.md`):** Missing before Addendum A → added as Guardrail #5 (GS1).
- **G2 (`Decision Log`):** Present in `ideate/SKILL.md` ✓; added to `build/SKILL.md` live-polish (GS2).
- **G3 (`Claims & Sources|adversarial|refute|Standards Compliance` in `skills/ideate/`):**
  - `skills/ideate/references/episode-spec.md:17,19,21,33` — present (closes M3).
  - `skills/ideate/references/fix-feature-spec.md:19` — present.
- **G4 (`ship` archival):** Present in `skills/ship/SKILL.md` (closes M4).
- **G5 (`read AGENTS.md` in global `AGENTS.md`):** Missing before Addendum A → added as Guardrail #6 + `CLAUDE.md` (M6).
- **G6 (`fake|getUserMedia|simulated input` in `skills/check-ui/`):**
  - `skills/check-ui/SKILL.md:51,56,60-62,68,97,107` — full Playwright fake-media recipe owned here (enables M1 single-owner pointer).
- **G7 (`rules/skills` in `check-{code,feature,weekly,fixes}`):** 0 matches before Addendum A → added to all 4 skills + `verify-build` (S1 + GS3).
- **G8 (`wc -c $AGENT_HOME/agents/AGENTS.md`):** `6,939 B` (`≤ 7 KB`, PASS).
- **G9 (`twice|check-ui|Spec approved|Approved` in `dispatch-fixes`, `check-fixes`, `plans/fixes/micro/README.md`):**
  - `dispatch-fixes/SKILL.md:14,17,20` (`Status: Approved`, two-failure big-model escalation, batch `check-ui` flag)
  - `check-fixes/SKILL.md:42-43` (single batch `/check-ui` run covering every visible card)
  - `plans/fixes/micro/README.md:3` (*"Spec approved"* before code) — closes M5.
