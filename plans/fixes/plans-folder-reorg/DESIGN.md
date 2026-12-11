# Fix Spec: Plans folder reorg (fixes, features, episodes) + Product Features workflow (`plans-folder-reorg`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"*).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-11 | Vijay: "fix spec approved. lets just take care of it" |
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

## 2A. Exact Execution Sequence (for Antigravity)
Do these in order. Do not push. Stop and ask Vijay if any step's check fails twice.

**Step 0 — Preconditions**
1. Spec must read `Fix Spec | Approved` (Vijay: "Fix spec approved"). If not, stop.
2. `git status --short` must be clean except `plans/FUTURE_EPISODES/.removed-20261211/` (Vijay's to delete). Note the base branch: `git branch --show-current`.
3. `npm run typecheck && npm run build && npm test` passes **before** any change (baseline). Record the test count.

**Step 1 — Inventory (read-only)**
4. `grep -rnE "plans/fixed|IMPLEMENTED_EPISODES" --include=*.md --include=*.ts --include=*.mjs --include=*.json . | grep -v node_modules > /tmp/reorg-before.txt` and keep the count.
5. Classify every hit as: (a) code/test that reads the path, (b) living-doc link, (c) history to leave (`plans/code_reviews/**`, `plans/worklogs/**`, Verification/Review Record rows that record a command as run, "moved to …" sign-off notes), (d) code/test comments. Known (a): `tests/standards-sync.test.ts` ~113 (exemptions), ~152 (archive scan), ~192–201 (FIX_TEMPLATE checks; unchanged).
6. Grep for code that enumerates `plans/FUTURE_EPISODES/*` or `plans/fixes/*` (readdir/glob). Any such code must skip `shipped/` after the move.

**Step 2 — Move folders (one `git mv` each, no content edits yet)**
7. `git mv plans/fixed plans/fixes/shipped`
8. `git mv plans/IMPLEMENTED_EPISODES plans/FUTURE_EPISODES/shipped`
9. Confirm `plans/fixed` and `plans/IMPLEMENTED_EPISODES` no longer exist and `git status` shows renames only (R100).

**Step 3 — Fix the test (category a)**
10. `tests/standards-sync.test.ts` ~152: scan `plans/fixes/shipped`, `plans/product-features/shipped`, `plans/FUTURE_EPISODES/shipped`.
11. Exemptions (~113): rewrite `fixed/<id>` → `fixes/shipped/<id>` and `IMPLEMENTED_EPISODES/...` → `FUTURE_EPISODES/shipped/...`.
12. Run only that test file. For each newly-scanned `product-features/shipped/<id>` that fails (no final-PASS `/check-code` row), add it to the exemptions with comment `// legacy: archived before product-features existed (Dec 11 2026)`. Do **not** edit their DESIGN.md review rows.
13. Any enumeration code from step 6: make it skip `shipped`.

**Step 4 — AGENTS.md**
14. Rename §"Fixes Workflow (`plans/fixes/` → `plans/fixed/`)" to "Fixes & Product Features Workflow". Keep the literal string `plans/fixes/FIX_TEMPLATE.md`.
15. Add the rule of thumb (product feature vs fix vs process/tooling) and the paths from §2.2.
16. Update the archive steps: fixes archive to `plans/fixes/shipped/<id>/`; features to `plans/product-features/shipped/<id>/`; episodes archive to `plans/FUTURE_EPISODES/shipped/` (replace every `IMPLEMENTED_EPISODES` mention, including the `../IMPLEMENTED_EPISODES/ideas.md` step).
17. Lines ~67, ~87–88, ~128: update paths/links.

**Step 5 — Living-doc links (category b)**
18. REQUIREMENTS.md (~19, 34, 81, 188), README.md, `plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md`, `plans/FUTURE_EPISODES/ideas.md` header (also replace stale `file:///home/antigravity_users/...` absolute links with relative ones), `plans/2.5d-migration-blueprint.md`, `rules/**/*.md`, and DESIGN.md prose under `plans/fixes/`, `plans/product-features/`, `plans/FUTURE_EPISODES/` (including the moved folders' own relative links, which are now one level deeper: e.g. `../../rules/` → `../../../rules/`).
19. `plans/fixes/deep-sea-stories-2.5d-pilot/DESIGN.md` ~20: `../../fixed/{spermy,heros}-in-2.5d` → `../../product-features/shipped/{spermy,heros}-in-2.5d`.
20. Leave category (c) and (d) untouched.

**Step 6 — Verify**
21. Re-run the step 4 grep → `/tmp/reorg-after.txt`. Every remaining hit must be category (c) or (d). List them in §4 Notes.
22. Check relative links in edited/moved Markdown resolve (a quick script that resolves each `](…)` target from the file's folder; report broken ones; fix any in category b).
23. `npm run typecheck && npm run build && npm test` — same test count as baseline (plus/minus only the archive-scan cases), all passing.

**Step 7 — Global skills (report only)**
24. grep `/data/agent-home/agents/skills/` (check-weekly incl. `picks.mjs`, check-feature, check-code, check-ui) for `plans/fixed`, `IMPLEMENTED_EPISODES`, or assumptions that specs only live in `plans/fixes/`. Write findings in §4 Notes with file:line. **Do not edit** the agents repo; Vijay decides.

**Step 8 — Commit & review**
25. One local commit: `fix(plans-folder-reorg): implemented` (moves + test + AGENTS.md + links together). No push.
26. Fill §4 rows, then run `/check-code <base-branch> plans/fixes/plans-folder-reorg` on the clean tree; resolve Must-Fix until PASS. `/check-ui` is N/A.
27. Report to Vijay: commit sha, test counts before/after, remaining grep hits, legacy exemptions added, skills findings. Wait for "Verified, archive the fix" → then `git mv plans/fixes/plans-folder-reorg plans/fixes/shipped/plans-folder-reorg`.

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
