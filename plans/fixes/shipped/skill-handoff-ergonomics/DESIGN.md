# Fix Spec: Skill Target Resolution & Handoff Ergonomics (`skill-handoff-ergonomics`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-17 | *"spec approved"* |
| 2a — Build & Polish | Complete | 2026-12-17 | *"start implementation"* |
| 2b — Checkpoint & Review | PASS | 2026-12-17 | Commit `agents@cafc49c` (`fix(skill-handoff-ergonomics): implemented`); `/check-code 20261217` `PASS`; `/check-ui` `N/A — nothing shipped changed` |
| Archived | Implemented | 2026-12-17 | Archived to `plans/fixes/shipped/skill-handoff-ergonomics/` |

- **Track:** `Process / Tooling` (`Track A` and `Track B` both `N/A — global lifecycle skill docs only; nothing shipped to the browser changes`)
- **Repos touched:**
  1. `$AGENT_HOME/agents` (`/data/agent-home/agents`) — `skills/build/SKILL.md`, `skills/verify-build/SKILL.md`, `skills/ship/SKILL.md`, `skills/ideate/SKILL.md`.
  2. `DeepForagers` (`$AGENT_HOME/DeepForagers`) — `plans/fixes/skill-handoff-ergonomics/DESIGN.md` (this spec & its verification record).
  *(Global `AGENTS.md` and `DeepForagers/AGENTS.md` remain untouched.)*

## Decision Log
| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-17 | Ideate | **Forgiving target resolution in `/build` and `/verify-build`:** exact match first (after stripping optional `YYYYMMDD-` / `-spec`), then case-insensitive partial/substring match; `0` args or `> 1` matches print a numbered list of eligible targets (plus a separate **Branches ready for cleanup** section in `/verify-build` no-arg scans) | Strict exact `<feature-folder>` only; auto-picking when multiple matches exist | Eliminates friction when pasting `-spec` branch names or resuming in a new session the next day without risking wrong-target builds. |
| 2026-12-17 | Ideate | **Branch inference in `/ship`:** if `/ship` is called without `<feature-folder>`, infer from current `<YYYYMMDD>-<slug>` branch or list `2b PASS` specs ready to archive | Requiring full `<feature-folder>` path every time | Consistent cross-session ergonomics across all 3 post-ideation skills. |
| 2026-12-17 | Ideate | **No automatic `/compact` (harness-impossible); add standardized `### Next Steps` handoff blocks (`2–4` bolded numbered items)** at the end of `ideate`, `build`, `verify-build`, and `ship` | Inline prose tail questions; auto-running `/compact` | Slash commands are user-only shortcuts; a dedicated `### Next Steps` block makes branch-delete prompts and `/compact` reminders impossible to miss. |
| 2026-12-17 | Ideate | Recommend `/compact` at Phase 1 → Phase 2a (`ideate` → `build`) and optionally at long Phase 2a → Phase 2b transitions, rather than forcing it before every skill | Mandatory `/compact` reminder before every skill including `verify-build` | `/ideate` → `/build` drops noisy sparring context cleanly into `DESIGN.md`, whereas Phase 2a context can still help resolve `/check-code` Must-Fix items. |

---

## 1. Problem & Root Cause

1. **Rigid slug/folder input in `/build` and missing target discovery in `/verify-build` & `/ship`:**
   - Users naturally paste the `-spec` branch name (e.g. `/build lifecycle-polish-spec` or `20261217-lifecycle-polish-spec`) or omit the argument altogether when starting a fresh session the next day.
   - `skills/verify-build/SKILL.md` currently documents **no** target argument or cross-session discovery at all — if `/verify-build` is run in a new session from the day branch, the agent has no rule for finding unverified builds or listing stale merged branches that need cleanup.
2. **Tail-buried prompts & forgotten `/compact`:**
   - Branch-delete questions (`git branch -d`) and phase-handoff reminders currently sit as plain inline sentences at the end of `ideate` and `ship` replies, making them easy to miss when transitioning directly into `/compact /build` or ending a session.
   - Users also forget to run `/compact` at the noisy `/ideate` → `/build` boundary (note: agents cannot invoke slash commands like `/compact` themselves).

---

## 2. Proposed Fix & Files Touched (`$AGENT_HOME/agents`)

1. **`skills/build/SKILL.md`**
   - **Add `Target Resolution` (before Step 0.2):** Accept `<slug-or-folder>`, partial `<slug>`, or no argument:
     1. Normalize optional leading `YYYYMMDD-` and trailing `-spec` from the argument.
     2. Check for an **exact** `<slug>` / `<feature-folder>` match first across `plans/{episodes,features,fixes}/*/DESIGN.md` and escalated `plans/fixes/micro/*/DESIGN.md` (`needs bigger model` or `≥ 2` failures); if matched, proceed directly.
     3. Otherwise run a case-insensitive **partial/substring** match against eligible specs (`Status: Approved` or `Implementation Ready`, excluding `local-ok` micro cards with `< 2` failures — if the user explicitly targets a `local-ok` micro card, Step 0.3 still redirects to `/dispatch-fixes`): `1` match → proceed; `0` or `> 1` matches → show numbered list.
     4. **No argument** (and not `--all-micro-issues`): scan eligible specs (`plans/{episodes,features,fixes}/*/DESIGN.md` + escalated `micro/`), print a **numbered list** (`# | Tree / Slug | Status | Summary`), and wait for the user's number choice before cutting the build branch.
   - **Standardize `Handoff to `/verify-build``:** End Phase 2a replies with a `### Next Steps` block (`2–3` **bolded** numbered items: live inspection / `/verify-build` trigger, plus optional `/compact /verify-build` if the thread is long).

2. **`skills/verify-build/SKILL.md`**
   - **Add `Target Resolution` (`/verify-build [<slug-or-branch>]`, before Step 0/1):**
     1. **Argument given:** Match exact (stripping optional `YYYYMMDD-` / `-spec`) or case-insensitive partial match against unarchived `DESIGN.md` files and local build branches (`YYYYMMDD-*`, excluding `*-spec` and `main`); if `> 1` matches, show a numbered list. Switch to the target's dev branch if not already on it.
     2. **No argument:** First check the active branch — if currently on a build branch (`<YYYYMMDD>-<slug>` or `<YYYYMMDD>-micro-escalated*`) or if uncommitted changes clearly map to one unverified `DESIGN.md`, use it. Otherwise (e.g., on `<YYYYMMDD>` or `main` in a new session), scan unarchived `DESIGN.md` files where `2b` is not `PASS` and unmerged local build branches (`YYYYMMDD-*`, excluding `*-spec`) and print a **numbered list** (`Ready to verify`) for the user to choose.
     3. **Separate Cleanup Section:** In the no-arg fallback list, also show a separate **`Branches ready for cleanup`** section (already-merged `*-spec` or build branches from `git branch --merged`) so stale branches are never confused with unverified builds and can be deleted (`git branch -d`) if the user wants.
   - **Update Step 5.3 (`Record Results & Handoff`):** End with a `### Next Steps` block (**1. Archive via `/ship` (`"Verified, archive it"` / `"Verified, archive the fix"` / `"Verified, archive the batch"`)**).

3. **`skills/ideate/SKILL.md`**
   - **Update Sign-Off Rules (`Final spec merge & handoff`):** Format the final reply's action tail as a `### Next Steps` block with **bolded** numbered items:
     - **1. Delete `<YYYYMMDD>-<slug>-spec`?** (if merged from a `-spec` branch; `git branch -d`).
     - **2. Run `/compact /build` (or open a fresh chat)** when ready to implement (keeps Phase 1 sparring out of Phase 2a).

4. **`skills/ship/SKILL.md`**
   - **Mode A Target Inference:** If `/ship` is invoked without `<feature-folder>`, infer from the active `<YYYYMMDD>-<slug>` build branch (or `<YYYYMMDD>-micro-escalated*`), or list unarchived `2b PASS` specs in a numbered list to pick from.
   - **Mode A Step 4 (`Optional Safe Branch Cleanup`):** Present the dev-branch delete prompt inside a dedicated `### Next Steps` block (**1. Delete `<dev-branch>`?** (`git branch -d`) · **2. Push / merge into `main` manually when ready**).

---

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — global skill documentation only; no UI, routing, or runtime state touched.`

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no visual, simulation, or runtime standards behavior changed.`

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `DeepForagers`: `npm run typecheck && npm run build && npm test` | PASS | 2026-12-17 | `525/525` tests passing across `80` suites (`standards-sync.test.ts` green) |
| Cross-skill consistency check (`ideate`, `build`, `verify-build`, `ship`, `AGENTS.md`) | PASS | 2026-12-17 | `AGENTS.md` unchanged at `7,079 B`; `Step 0.4` cross-ref verified |
| Local checkpoint commit (`fix(skill-handoff-ergonomics): implemented` in `$AGENT_HOME/agents`) | PASS | 2026-12-17 | `agents@cafc49c`; both repos clean after review commit |
| `/check-code 20261217 plans/fixes/skill-handoff-ergonomics` | PASS | 2026-12-17 | Reviewed `afcebdd` (DF), `agents@cafc49c`; Must-Fix: `0`; deferred: none |
| `/check-ui` | `N/A — nothing shipped changed` | 2026-12-17 | Skill docs only |
