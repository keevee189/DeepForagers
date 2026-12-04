# Fix Spec: Rename & Redefine the Review Skills — Inside (Code) vs Outside (UI) (`review-skills-rename`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).

> **Logged 2026-12-03 for 2026-12-04.** Ideation only. Start after `hero-inspect-zoom` is archived, so the two changes don't collide in `AGENTS.md` and the templates.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-03 | User: *"i do not like the name grill-this and audit-me … grill-this → check the code and at the code level make sure there are no mistakes; audit-me → check the UI and make sure UI is built to spec and has no issues (performance, rendering etc). … look at it from the inside as well as from completely outside."* Then: *"create a fix or a work item … We can work on that tomorrow"* |
| Implemented | Pending | | Commit (`fix(review-skills-rename): implemented`): |
| Archived | Pending | | |

- **Track:** Neither A nor B: this is process and tooling (shared skills, gate docs, one sync test). Both track checklists are `N/A` (§3).
- **Governing standards:** none directly. `tests/standards-sync.test.ts` enforces the review-row rule that names the skill.

## 1. Problem & Root Cause
The two post-implementation review skills are named for a tone, not a scope:
- `grill-this` is meant to be the **inside** review: read the code and find mistakes at code level.
- `audit-me` is meant to be the **outside** review: use the running UI and confirm it is built to spec, with no rendering, layout or performance issues.

Today the names don't say this, and the two scopes overlap: `audit-me` also reads the git diff, so it isn't a truly outside view.

## 2. Proposed Fix & Files Touched (draft: to settle tomorrow)
**Names (proposal):** `grill-this` → **`inspect-code`**, `audit-me` → **`inspect-ui`**. Alternatives: `code-review-inside` / `ui-review-outside`. Avoid plain `code-review`, which clashes with the built-in skill.

**Redefinitions (proposal):**
- **`inspect-code` (inside):** input is the base branch and diff, plus `DESIGN.md`, `REQUIREMENTS.md` and `rules/standards/`. It checks:
  - logic bugs and state edge cases (pause, resize, re-entry, boundaries);
  - binding standard invariants;
  - missing or weak tests;
  - needless complexity.
- **`inspect-ui` (outside):** input is the live URL plus `DESIGN.md` and `REQUIREMENTS.md` only, **no diff** (a tester who never saw the code). It checks:
  - matches the spec at `1280×800` and `390×844`;
  - HUD clearance and overlaps;
  - smooth frame rate, no jank;
  - zero console errors;
  - keyboard and touch parity;
  - the visual standards (X-Ray, callouts, dimensional rendering, soundscape audible behavior);
  - on-screen science claims against the Science Claims Table (a gap today).
- Both keep the **Must-Fix / Should-Fix / Nice-to-have** verdict format, so "resolve every Must-Fix" stays unchanged.

**Files touched:**
- Shared skills (one copy, also used by Antigravity): `/home/antigravity_users/agents/skills/grill-this/`, `/home/antigravity_users/agents/skills/audit-me/` (rename the folders and update the `SKILL.md` name, description and body); `scaffold-project` templates that mention them.
- `~/.claude/CLAUDE.md` §8 (review gate).
- This repo:
  - `AGENTS.md` (archival gate, fixes workflow, review row);
  - `plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md`;
  - `plans/fixes/FIX_TEMPLATE.md`;
  - any active `plans/FUTURE_EPISODES/*/DESIGN.md` and `plans/fixes/*/DESIGN.md` that name the skills;
  - `tests/standards-sync.test.ts` (see the risk below).
- Memory note `review-skills-rename-idea` (mark done).

**Risk:** `tests/standards-sync.test.ts` checks the "`/grill-this` review row" in every folder archived from 2026-12-03 on. It must accept **both** names (old for already-archived folders, new from now on), or the suite goes red. Don't rewrite archived `DESIGN.md` files.

**Open questions for tomorrow:**
1. Final names: `inspect-code` / `inspect-ui`, or another pair?
2. Should `inspect-ui` really be diff-blind, or allowed to glance at the file list only?
3. Do science-claim checks move into `inspect-ui`, or stay a separate step?
4. Keep the old names as thin aliases for a while, or do a clean cut?

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — no app code changes.

### Track B — Visual, Simulation & Standards Retrofit
N/A — no rendering or simulation changes. The only repo code touched is `tests/standards-sync.test.ts`.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | `standards-sync` passes with old and new review-row names |
| Skills load under the new names (Claude and Antigravity) | | | Old names removed or aliased per Q4 |
| `grep` finds no stale `grill-this` / `audit-me` outside archived folders | | | |
| Local checkpoint commit (`fix(review-skills-rename): implemented`) | | | Clean git tree before review |
| Review with the renamed skill (`/inspect-code <base-branch>`) | | | Must-fix items resolved? |
