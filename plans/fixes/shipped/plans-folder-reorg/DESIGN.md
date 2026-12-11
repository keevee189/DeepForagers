# Fix Spec: Plans folder reorg (fixes, features, episodes) + Product Features workflow (`plans-folder-reorg`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"*).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-11 | Vijay: "fix spec approved. lets just take care of it"; Option B (`plans/episodes/` + `plans/episodes/shipped/`) confirmed 2026-12-11: "I like 1. Lets just call it episodes. so it is plan B."; `plans/product-features` → `plans/features` confirmed 2026-12-11: "Got it. Lets do that then" (deliberate feature changes also file under `plans/features/`). |
| Implemented | Done | 2026-12-11 | `ba8276c` (`fix(plans-folder-reorg): implemented`), `37e90b2` (`features` rename) |
| Archived | Done | 2026-12-11 | Vijay: "Verified, archive the fix" → moved to `plans/fixes/shipped/plans-folder-reorg/` |

- **Track:** `Track A — UI / Routing / State` → N/A (no app code). This is repo process/tooling: docs + one test.
- **Builder:** Antigravity (Claude quota reserved).
- **Base branch:** `20261210-story-log-one-story` (holds the features commits 4b974da, 130f028, b6b28e2, d1f4a0a), or wherever those land.

## 1. Problem & Root Cause
New user-facing features were being filed as "fixes". On Dec 11 Vijay created `plans/features/` (active) and `plans/features/shipped/` (archived) and moved story-log-one-story, ask-out-loud, and 5 shipped features (atlas-arrow-navigation, atlas-species-search, gemini-expand-shortcut, heros-in-2.5d, spermy-in-2.5d) there. Remaining gaps:
- AGENTS.md only describes `plans/fixes/ → plans/fixed/`, so agents will keep filing features as fixes.
- `tests/standards-sync.test.ts:152` (exemptions from `:113`, named `fixed/<id>`) requires a final-PASS `/check-code` row in every archived DESIGN.md, but only scans `plans/fixed` and `plans/IMPLEMENTED_EPISODES`. Anything in `features/shipped` skips the check.
- Vijay (Dec 11) wants the same "archive lives inside its tree" shape everywhere: `plans/fixed/` (32 folders) under `plans/fixes/shipped/`, and `plans/FUTURE_EPISODES/` + `plans/IMPLEMENTED_EPISODES/` unified as `plans/episodes/` + `plans/episodes/shipped/`.

## 2. Proposed Fix & Files Touched
**2.1 Move the fixes archive.** `git mv plans/fixed plans/fixes/shipped` (name decided by Vijay, Dec 11: "i like fixes/shipped it is consistent"). History preserved. Result:
- `plans/fixes/<id>/` active · `plans/fixes/shipped/<id>/` archived · `plans/fixes/FIX_TEMPLATE.md` unchanged
- `plans/features/<id>/` active · `plans/features/shipped/<id>/` archived

**2.2 AGENTS.md** (keep the literal string `plans/fixes/FIX_TEMPLATE.md`; asserted at `standards-sync.test.ts:194`)
- Rename §"Fixes Workflow (`plans/fixes/` → `plans/fixed/`)" (line ~75) to "Fixes & Product Features Workflow".
- Add the rule of thumb: **product feature** = a new user-facing capability (e.g. Atlas search, 2.5D heroes, Story Log redesign, Ask Out Loud); **fix** = something broken or off-spec (text leaks, pill clearance, Esc dismiss). Process/tooling specs (skills, guards, gates) stay under `plans/fixes/`.
- Paths: features in `plans/features/<id>/` → archive to `plans/features/shipped/<id>/`; fixes archive to `plans/fixes/shipped/<id>/`.
- Same template (`FIX_TEMPLATE.md`), track checklists, review steps and sign-off phrases for both ("Fix spec approved", "Verified, archive the fix"). No new phrases.
- Platform ideas still start in `plans/FUTURE_EPISODES/ideas.md` and get a `features/<id>/` folder at spec stage.
- Update the archive links at lines ~67 (ui-issues), ~87–88 (archive move), ~128 (`plans/fixed/check-feature-skill` link; "Findings become fix specs under `plans/fixes/`" stays).

**2.3 Test `tests/standards-sync.test.ts`**
- Line ~152: scan `plans/fixes/shipped`, `plans/features/shipped` and `plans/episodes/shipped` (see 2.6).
- Exemption lists (`legacy` ~113 and `preSwitch` ~137): rename `fixed/<id>` and `IMPLEMENTED_EPISODES/<id>` entries to `fixes/shipped/<id>` and `episodes/shipped/<id>`. Add the 5 moved features as **legacy exemptions** unless their DESIGN.md already has a final-PASS `/check-code` row (check each; only exempt the ones that fail).
- Line ~182: pinned-exemplar check uses `plans/episodes/shipped` and `plans/episodes`.
- Line ~192–201 unchanged.

**2.4 Links in docs**
- REQUIREMENTS.md lines ~19, 34, 81, 188 (`plans/fixed/no-bends-claim`, `plans/fixed/known-text-leaks`, and the 2.5D pilot/rollout paths).
- `plans/fixes/deep-sea-stories-2.5d-pilot/DESIGN.md` line ~20: `../../fixed/spermy-in-2.5d` and `../../fixed/heros-in-2.5d` → `../../features/shipped/...` (already broken).
- All `plans/fixed/<id>` links in living docs under `plans/` (blueprints, DESIGN.md prose) → `plans/fixes/shipped/<id>`. **Leave unchanged:** `plans/code_reviews/**`, `plans/worklogs/**`, and Verification/Review Record rows that record a command as it was run.
- Leave the ~20 comment mentions in `ts/` and `tests/` (nothing reads them); optional sweep only if trivial.

**2.5 Global skills (agents repo, `/data/agent-home/agents/skills/`)** — check, report, don't edit without Vijay:
- grep check-weekly (incl. `picks.mjs`, CONFIG/LEDGER handling), check-feature, check-code, check-ui for `plans/fixed` or assumptions that specs live only in `plans/fixes/`. Report hits; propose edits in this spec's Notes.

**2.6 Move episodes & shipped episodes** (Vijay, Dec 11 Option B: rename `FUTURE_EPISODES` → `episodes` and `IMPLEMENTED_EPISODES` → `episodes/shipped`)
- `git mv plans/FUTURE_EPISODES plans/episodes` and `git mv plans/IMPLEMENTED_EPISODES plans/episodes/shipped` (keeps its own `ideas.md` archive file inside).
- Update every reference: AGENTS.md (Stage/archival rules, the `../IMPLEMENTED_EPISODES/ideas.md` archive step → `../shipped/ideas.md`), `plans/episodes/ideas.md` header links (also replace stale absolute `file:///home/antigravity_users/...` paths with relative ones), `DESIGN_TEMPLATE.md`, `REQUIREMENTS.md`, `README.md`, `plans/weekly_checks/CONFIG.md`, and any `rules/standards/*.md` links.
- Test `standards-sync.test.ts`: scan `plans/episodes/shipped` instead of `plans/IMPLEMENTED_EPISODES`; update `legacy`, `preSwitch`, and pinned-exemplar paths; update `FUTURE_EPISODES` refs (`DESIGN_TEMPLATE.md`, active `plans/episodes/*/DESIGN.md` skipping `shipped/`). Grep `tests/` and `ts/` for `IMPLEMENTED_EPISODES` / `FUTURE_EPISODES` in code (not comments) and update.
- Watch for code that enumerates `plans/episodes/*` as "candidate episodes": after the move it sees `shipped/` as a dir, so skip `shipped`.
- Global skills (check-weekly etc.): report any `IMPLEMENTED_EPISODES` / `FUTURE_EPISODES` references (same rule as 2.5).

**Not in scope:** moving `deep-sea-stories-2.5d-pilot` and `hero-25d-v2` to `features/` (wait until their in-flight build lands), a separate FEATURE_TEMPLATE, new sign-off phrases.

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
8. `git mv plans/FUTURE_EPISODES plans/episodes`
   `git mv plans/IMPLEMENTED_EPISODES plans/episodes/shipped`
9. Confirm `plans/fixed`, `plans/FUTURE_EPISODES`, and `plans/IMPLEMENTED_EPISODES` no longer exist and `git status` shows renames only (R100).

**Step 3 — Fix the test (category a)**
10. `tests/standards-sync.test.ts` ~152: scan `plans/fixes/shipped`, `plans/features/shipped`, `plans/episodes/shipped`.
11. Exemptions (`legacy` ~113, `preSwitch` ~137): rewrite `fixed/<id>` → `fixes/shipped/<id>` and `IMPLEMENTED_EPISODES/...` → `episodes/shipped/...`; update `FUTURE_EPISODES` refs (lines ~17, 29, 60–61, 182–186).
12. Run only that test file. For each newly-scanned `features/shipped/<id>` that fails (no final-PASS `/check-code` row), add it to the exemptions with comment `// legacy: archived before features existed (Dec 11 2026)`. Do **not** edit their DESIGN.md review rows.
13. Any enumeration code from step 6 (`standards-sync.test.ts:63`): make it skip `shipped`.

**Step 4 — AGENTS.md**
14. Rename §"Fixes Workflow (`plans/fixes/` → `plans/fixed/`)" to "Fixes & Product Features Workflow". Keep the literal string `plans/fixes/FIX_TEMPLATE.md`.
15. Add the rule of thumb (product feature vs fix vs process/tooling) and the paths from §2.2.
16. Update the archive steps: fixes archive to `plans/fixes/shipped/<id>/`; features to `plans/features/shipped/<id>/`; episodes live in `plans/episodes/<slug>/` and archive to `plans/episodes/shipped/<slug>/` (replace every `FUTURE_EPISODES` and `IMPLEMENTED_EPISODES` mention, including the `../IMPLEMENTED_EPISODES/ideas.md` step → `../shipped/ideas.md`).
17. Lines ~67, ~87–88, ~128: update paths/links.

**Step 5 — Living-doc links (category b)**
18. REQUIREMENTS.md (~19, 34, 81, 145–188), README.md, `plans/episodes/DESIGN_TEMPLATE.md`, `plans/episodes/ideas.md` header (also replace stale `file:///home/antigravity_users/...` absolute links with relative ones), `plans/2.5d-migration-blueprint.md`, `plans/weekly_checks/CONFIG.md`, `rules/**/*.md`, and DESIGN.md prose under `plans/fixes/`, `plans/features/`, `plans/episodes/` (including the moved folders' own relative links, which are now one level deeper: e.g. `../../rules/` → `../../../rules/`).
19. `plans/fixes/deep-sea-stories-2.5d-pilot/DESIGN.md` ~20: `../../fixed/{spermy,heros}-in-2.5d` → `../../features/shipped/{spermy,heros}-in-2.5d`.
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
| `npm run typecheck && npm run build && npm test` | **PASS** (427/427, 61 suites) | 2026-12-11 | Baseline 427/427 → post-reorg 427/427; `standards-sync` scans `fixes/shipped`, `features/shipped`, `episodes/shipped` (0 new legacy exemptions needed) |
| `grep -rnE "plans/fixed\|IMPLEMENTED_EPISODES\|FUTURE_EPISODES" --include=*.md --include=*.ts --include=*.mjs --include=*.json .` | **PASS** (0 live links/code paths left) | 2026-12-11 | Remaining hits are category (c) historical logs/review-record rows (`code_reviews/`, `worklogs/`, `/check-ui` rows, `episode-soundscape-richness` note) and category (d) `ts/`/`tests/` comments |
| Live browser check | N/A — nothing shipped changed | | |
| Local checkpoint commit (`fix(plans-folder-reorg): implemented`) | **PASS** (`ba8276c`) | 2026-12-11 | Clean git tree before review |
| `/check-code 20261211-1 plans/fixes/plans-folder-reorg` | **PASS** | 2026-12-11 | Reviewed `ba8276c`, `features` rename verified at `37e90b2`; Must-Fix: 0; deferred: none |
| `/check-ui ...` | N/A — nothing shipped changed | | |

## 5. Open Questions for Vijay
1. ~~Archive folder name~~ **Decided Dec 11:** `plans/fixes/shipped/`.
2. ~~Folder name `FUTURE_EPISODES/shipped` reads a little odd ("future" + "shipped").~~ **Decided Dec 11 (Option B):** rename `FUTURE_EPISODES` → `plans/episodes/` and `IMPLEMENTED_EPISODES` → `plans/episodes/shipped/`.
3. When this spec archives, it goes to the new `plans/fixes/shipped/plans-folder-reorg/` (fine), confirm.

## 6. Global Skills Audit (Read-Only, `/data/agent-home/agents/skills/`)
- `check-code/SKILL.md:9` — example still reads `(e.g. plans/FUTURE_EPISODES/<slug> or plans/fixes/<id>)`; update to `plans/episodes/<slug>`, `plans/features/<id>`, or `plans/fixes/<id>`.
- `check-ui/SKILL.md:12` — example still reads `(e.g. plans/FUTURE_EPISODES/<slug> or plans/fixes/<id>)`; update to `plans/episodes/<slug>`, `plans/features/<id>`, or `plans/fixes/<id>`.
- `check-feature/SKILL.md:74` — `Findings become fix specs under plans/fixes/ as usual.` (still accurate).
- `check-weekly/` (`SKILL.md`, `picks.mjs`) — reads `plans/weekly_checks/CONFIG.md` dynamically (`spec_paths` updated in this fix); no hardcoded `FUTURE_EPISODES`, `IMPLEMENTED_EPISODES`, or `plans/fixed`.
