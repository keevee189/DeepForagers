# Fix Spec: Plans folder reorg (fixes, features, episodes) + Product Features workflow (`plans-folder-reorg`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"*).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-11 | Vijay chose "Short fix spec for Antigravity" |
| Implemented | Pending | | Commit (`fix(plans-folder-reorg): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State` → N/A (no app code). This is repo process/tooling: docs + one test.
- **Builder:** Antigravity (Claude quota reserved).
- **Base branch:** `20261210-story-log-one-story` (holds the product-features commits 4b974da, 130f028, b6b28e2, d1f4a0a), or wherever those land.

## 1. Problem & Root Cause
New user-facing features were being filed as "fixes". On Dec 11 Vijay created `plans/product-features/` (active) and `plans/product-features/shipped/` (archived) and moved story-log-one-story, ask-out-loud, and 5 shipped features (atlas-arrow-navigation, atlas-species-search, gemini-expand-shortcut, heros-in-2.5d, spermy-in-2.5d) there. Remaining gaps:
- AGENTS.md only describes `plans/fixes/ → plans/fixed/`, so agents will keep filing features as fixes.
- `tests/standards-sync.test.ts:152` (exemptions from `:113`, named `fixed/<id>`) requires a final-PASS `/check-code` row in every archived DESIGN.md, but only scans `plans/fixed` and `plans/IMPLEMENTED_EPISODES`. Anything in `product-features/shipped` skips the check.
- Vijay (Dec 11) wants the same "archive lives inside its tree" shape everywhere: `plans/fixed/` (32 folders) under `plans/fixes/`, and `plans/IMPLEMENTED_EPISODES/` under `plans/FUTURE_EPISODES/`.

## 2. Proposed Fix & Files Touched
**2.1 Move the fixes archive.** `git mv plans/fixed plans/fixes/shipped` (name decided by Vijay, Dec 11: "i like fixes/shipped it is consistent"). History preserved. Result:
- `plans/fixes/<id>/` active · `plans/fixes/shipped/<id>/` archived · `plans/fixes/FIX_TEMPLATE.md` unchanged
- `plans/product-features/<id>/` active · `plans/product-features/shipped/<id>/` archived

**2.2 AGENTS.md** (keep the literal string `plans/fixes/FIX_TEMPLATE.md`; asserted at `standards-sync.test.ts:194`)
- Rename §"Fixes Workflow (`plans/fixes/` → `plans/fixed/`)" (line ~75) to "Fixes & Product Features Workflow".
- Add the rule of thumb: **product feature** = a new user-facing capability (e.g. Atlas search, 2.5D heroes, Story Log redesign, Ask Out Loud); **fix** = something broken or off-spec (text leaks, pill clearance, Esc dismiss). Process/tooling specs (skills, guards, gates) stay under `plans/fixes/`.
- Paths: features in `plans/product-features/<id>/` → archive to `plans/product-features/shipped/<id>/`; fixes archive to `plans/fixes/shipped/<id>/`.
- Same template (`FIX_TEMPLATE.md`), track checklists, review steps and sign-off phrases for both ("Fix spec approved", "Verified, archive the fix"). No new phrases.
- Platform ideas still start in `plans/FUTURE_EPISODES/ideas.md` and get a `product-features/<id>/` folder at spec stage.
- Update the archive links at lines ~67 (ui-issues), ~87–88 (archive move), ~128 (`plans/fixed/check-feature-skill` link; "Findings become fix specs under `plans/fixes/`" stays).

**2.3 Test `tests/standards-sync.test.ts`**
- Line ~152: scan `plans/fixes/shipped`, `plans/product-features/shipped` and `plans/FUTURE_EPISODES/shipped` (see 2.6).
- Exemption list (~113): rename `fixed/<id>` entries to the new paths. Add the 5 moved features as **legacy exemptions** unless their DESIGN.md already has a final-PASS `/check-code` row (check each; only exempt the ones that fail).
- Line ~192–201 unchanged.

**2.4 Links in docs**
- REQUIREMENTS.md lines ~19, 34, 81, 188 (`plans/fixed/no-bends-claim`, `plans/fixed/known-text-leaks`, and the 2.5D pilot/rollout paths).
- `plans/fixes/deep-sea-stories-2.5d-pilot/DESIGN.md` line ~20: `../../fixed/spermy-in-2.5d` and `../../fixed/heros-in-2.5d` → `../../product-features/shipped/...` (already broken).
- All `plans/fixed/<id>` links in living docs under `plans/` (blueprints, DESIGN.md prose) → `plans/fixes/shipped/<id>`. **Leave unchanged:** `plans/code_reviews/**`, `plans/worklogs/**`, and Verification/Review Record rows that record a command as it was run.
- Leave the ~20 comment mentions in `ts/` and `tests/` (nothing reads them); optional sweep only if trivial.

**2.5 Global skills (agents repo, `/data/agent-home/agents/skills/`)** — check, report, don't edit without Vijay:
- grep check-weekly (incl. `picks.mjs`, CONFIG/LEDGER handling), check-feature, check-code, check-ui for `plans/fixed` or assumptions that specs live only in `plans/fixes/`. Report hits; propose edits in this spec's Notes.

**2.6 Move shipped episodes** (Vijay, Dec 11: "and similarly IMPLEMENTED_EPISODES into FUTURE_EPISODES/shipped")
- `git mv plans/IMPLEMENTED_EPISODES plans/FUTURE_EPISODES/shipped` (keeps its own `ideas.md` archive file inside).
- Update every reference: AGENTS.md (Stage/archival rules, the `../IMPLEMENTED_EPISODES/ideas.md` archive step), `plans/FUTURE_EPISODES/ideas.md` header links (they also still use stale absolute `file:///home/antigravity_users/...` paths; make them relative), DESIGN_TEMPLATE.md, REQUIREMENTS.md, README.md, and any `rules/standards/*.md` links.
- Test `standards-sync.test.ts:152`: scan `plans/FUTURE_EPISODES/shipped` instead of `plans/IMPLEMENTED_EPISODES`; update exemptions that name `IMPLEMENTED_EPISODES/...`. Grep `tests/` and `ts/` for `IMPLEMENTED_EPISODES` in code (not comments) and update.
- Watch for code that enumerates `plans/FUTURE_EPISODES/*` as "candidate episodes": after the move it would see `shipped/` as a slug. Grep and guard.
- Global skills (check-weekly etc.): report any `IMPLEMENTED_EPISODES` references (same rule as 2.5).

**Not in scope:** moving `deep-sea-stories-2.5d-pilot` and `hero-25d-v2` to `product-features/` (wait until their in-flight build lands), a separate FEATURE_TEMPLATE, new sign-off phrases.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — no app code changes.
### Track B — Visual, Simulation & Standards Retrofit
N/A — no rendering/simulation/copy changes. Standards docs under `rules/` only if they link `plans/fixed` (grep and update links).

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | standards-sync must pass with the new scan dirs |
| `grep -rn "plans/fixed\|IMPLEMENTED_EPISODES" --include=*.md --include=*.ts .` (excluding code_reviews, worklogs, review-record rows, comments) | | | expect no live links or code paths left |
| Live browser check | N/A — nothing shipped changed | | |
| Local checkpoint commit (`fix(plans-folder-reorg): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/plans-folder-reorg` | | | |
| `/check-ui ...` | N/A — nothing shipped changed | | |

## 5. Open Questions for Vijay
1. ~~Archive folder name~~ **Decided Dec 11:** `plans/fixes/shipped/`.
2. Folder name `FUTURE_EPISODES/shipped` reads a little odd ("future" + "shipped"). Optional later: rename `FUTURE_EPISODES` to `episodes` (bigger change; not in this spec).
3. When this spec archives, it goes to the new `plans/fixes/shipped/plans-folder-reorg/` (fine), confirm.
