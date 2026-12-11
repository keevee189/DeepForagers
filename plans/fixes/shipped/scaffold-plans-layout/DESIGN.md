# Fix Spec: Scaffold template + global CLAUDE.md use the new plans layout (`scaffold-plans-layout`)

> **How to use:** Lives at `plans/fixes/shipped/scaffold-plans-layout/DESIGN.md` in DeepForagers (process/tooling spec, like check-feature-skill). The edits land in the **agents repo** (`/data/agent-home/agents`). Do not edit until signed off (*"Fix spec approved"*).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-11 | Vijay chose "Yes, as a short fix spec"; then "fix spec approved" (21:17) and "A. But lets do that in a work tree.. you can branch of 20261211-1-ask-out-loud" (21:18) |
| Implemented | Done | 2026-12-11 | Commit (agents repo, branch `20261211-scaffold-plans-layout`): `dd980cf`. DeepForagers: `fix(scaffold-plans-layout): implemented` on branch `20261211-scaffold-plans-layout` (worktree `../DeepForagers-scaffold-plans-layout`). Not pushed. |
| Archived | Archived | 2026-12-11 | Vijay: "verified, archive the fix" |

- **Track:** N/A (no app code). Docs, templates and one template test in the agents repo.
- **Builder:** Claude (2026-12-11), in worktrees: `/data/agent-home/agents-scaffold-plans-layout` and `/data/agent-home/DeepForagers-scaffold-plans-layout`.
- **Base:** agents repo `main` (8c75502 already updated the check-code / check-ui examples; local, not pushed).

## 1. Problem & Root Cause
On Dec 11 DeepForagers moved to `plans/episodes/`, `plans/features/` (+ `abandoned/`) and `plans/fixes/`, each with a `shipped/` archive inside (see `plans/fixes/shipped/plans-folder-reorg`). The global setup still describes the old layout, so every **new** project scaffolded from it, and every agent reading the global rules, gets `FUTURE_EPISODES` / `IMPLEMENTED_EPISODES` / `plans/fixed` and no features category.

Known hits (from the Dec 11 grep, 8c75502 session):
- `skills/scaffold-project/SKILL.md` lines ~3, 40, 47–50.
- `skills/scaffold-project/templates/`: AGENTS.md, README.md, REQUIREMENTS.md, rules/standards/README.md, the DESIGN, FIX and ideas templates, and the folder `templates/plans/FUTURE_EPISODES/`.
- `skills/scaffold-project/templates/tests/standards-sync.test.ts` lines ~13, 52, 71.
- Global CLAUDE.md / AGENTS.md §6 and §8 (folder layout and archive rules).
- No skill mentions `product-features`.

## 2. Proposed Fix & Files Touched
**2.1 Template folders.** `git mv` so a new project gets:
- `plans/episodes/` (DESIGN_TEMPLATE.md, ideas.md, preview-base.html if templated) + `plans/episodes/shipped/`
- `plans/features/` + `plans/features/shipped/` + `plans/features/abandoned/`
- `plans/fixes/` (FIX_TEMPLATE.md) + `plans/fixes/shipped/`
- Empty `shipped/` / `abandoned/` folders get a `.gitkeep` **in the template only** (a fresh project has nothing archived yet, so git would otherwise drop them).

**2.2 Template docs** (AGENTS.md, README.md, REQUIREMENTS.md, rules/standards/README.md, DESIGN/FIX/ideas templates): replace old paths; copy the "Fixes & Features workflow" wording from DeepForagers AGENTS.md (feature = new user-facing capability, fix = broken/off-spec or process; same template and sign-off phrases for both).

**2.3 Template test** `templates/tests/standards-sync.test.ts`: scan `fixes/shipped`, `features/shipped`, `episodes/shipped`, mirroring DeepForagers. Episode-folder filters skip `shipped` and `abandoned`. **Fail (not skip) if a listed `shipped/` folder is missing** (this is the gap noted in DeepForagers' own test; port the same one-line check back there as part of this spec).

**2.4 scaffold-project SKILL.md**: update the layout description and step list.

**2.5 Global CLAUDE.md / AGENTS.md §6, §8**: describe the three trees + `shipped/`; keep section numbers.

**2.6 DeepForagers housekeeping (one line, same commit as the DeepForagers test change):** `plans/features/shipped/expedition-atlas-landing/DESIGN.md` links `./preview.html`, which was never committed (lost with the old laptop). Replace the link with "Prototype not kept; see the live Atlas" (Vijay agreed Dec 11).

**Not in scope:** migrating any other existing project; new sign-off phrases; a FEATURE_TEMPLATE.

## 2A. Execution Sequence
1. Check: spec says Approved; agents repo on `main`, clean tree. Run `grep -rn "FUTURE_EPISODES\|IMPLEMENTED_EPISODES\|plans/fixed\|product-features" skills/ AGENTS.md CLAUDE.md` and paste the hit list here.
2. 2.1 folder moves (`git mv`), add template `.gitkeep`s.
3. 2.2 doc edits, 2.4 SKILL.md, 2.5 global rules.
4. 2.3 template test; then the same missing-folder check in DeepForagers `tests/standards-sync.test.ts`, plus the 2.6 link edit.
5. Re-run the step 1 grep: expect zero hits (except history/changelog text).
6. Dry run: scaffold a throwaway project in `/tmp`, run its test suite, confirm the tree and PASS; delete it.
7. DeepForagers: `npm test` PASS.
8. Commit (agents repo; DeepForagers test change separately). Do not push. Fill the Verification table.

## 3. Verification
| Check | Result | Notes |
| :--- | :--- | :--- |
| Step 1 grep hit list pasted | Done | 38 hits; see Appendix A |
| Step 5 grep: zero stale hits | PASS | Same grep over `skills/` + `AGENTS.md`: 0 hits (also none for `fixed/`, `FUTURE`, `future-ideas`) |
| Scaffold dry run: tree + tests PASS | PASS | Scaffolded `dry-run-proj` in the session scratchpad: tree = `plans/episodes/{DESIGN_TEMPLATE.md,ideas.md,preview-base.html,shipped/ideas.md}`, `plans/features/{shipped,abandoned}/.gitkeep`, `plans/fixes/{FIX_TEMPLATE.md,shipped/.gitkeep}`; typecheck + build OK, `npm test` 8/8 pass. Negative check: deleting `plans/features/shipped/` makes the archived-row test fail. Deleted afterwards. |
| DeepForagers `npm test` PASS (with missing-folder check) | PASS | `npm run typecheck && npm run build && npm test`: 441/441 pass (a first `npm test` without `dist/` failed 2 PWA tests that need the build, which is expected) |
| `/check-code main` (agents repo diff) | PASS | Reviewed `c36e686`; Must-Fix: 0; Should-Fix 2 (global §6 index move only applies to episodes; §8 `abandoned/` wording vs pre-created `features/abandoned/`) fixed by amend → `dd980cf`; Should-Fix 1 = record the added episodes test (Decision Log below); deferred: none |

## 4. Open Questions
1. ~~Is the global rules file `CLAUDE.md` or `AGENTS.md` in the agents repo (or both)?~~ **Resolved:** only `AGENTS.md` exists in the agents repo; `~/.claude/CLAUDE.md` is a symlink to `~/.agents/AGENTS.md` → `/data/agent-home/agents/AGENTS.md`. One file, edited once.

## Decision Log
| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-11 | Implemented | Template two-stage gate applies to `plans/episodes/` (the project's main content unit) + major visual features; features and fixes use the lean `FIX_TEMPLATE.md` workflow, wording copied from DeepForagers AGENTS.md | A separate generic "features" two-stage tree | Mirrors DeepForagers exactly, as §2.2 asks |
| 2026-12-11 | Implemented | Added a template test that each active `plans/episodes/<slug>/DESIGN.md` covers every standard (skipping `shipped`/`abandoned`) | No episode-folder test (old template had none) | §2.3 asks for episode-folder filters skipping `shipped`/`abandoned`; this is the filter's natural home and enforces the Living Directory Rule the template AGENTS.md already claims |
| 2026-12-11 | Implemented | `.gitkeep` only in `features/shipped`, `features/abandoned`, `fixes/shipped`; `episodes/shipped` holds `ideas.md` so needs none; no `episodes/abandoned` or `fixes/abandoned` | Pre-create every `abandoned/` | Follows §2.1's list; AGENTS.md says the others are created when first needed |
| 2026-12-11 | Implemented | DeepForagers test: replaced `if (!fs.existsSync(dir)) continue;` with an `assert.ok` | Separate test | One-line port, as §2.3 says |

## Appendix A — Step 1 grep hits (agents repo `main` @ 8c75502)
```
skills/scaffold-project/SKILL.md:3:description: Create a new Node + strict TypeScript + HTML web project with the standard layout (rules/standards, plans/FUTURE_EPISODES → IMPLEMENTED_EPISODES, plans/fixes → fixed), the two-stage design gate in AGENTS.md, README/REQUIREMENTS, and a green typecheck/build/test from the first commit
skills/scaffold-project/SKILL.md:40:- that the next step is **ideation**: the first feature starts at Stage 1a in `plans/FUTURE_EPISODES/<slug>/DESIGN.md` (copied from `DESIGN_TEMPLATE.md`). Scaffolding is not approval to build features.
skills/scaffold-project/SKILL.md:47:  - `plans/FUTURE_EPISODES/` with `ideas.md`, `DESIGN_TEMPLATE.md` and `preview-base.html`;
skills/scaffold-project/SKILL.md:48:  - `plans/IMPLEMENTED_EPISODES/ideas.md`;
skills/scaffold-project/SKILL.md:50:  - `plans/fixed/`.
skills/scaffold-project/templates/README.md:53:- `plans/`: feature designs (`FUTURE_EPISODES/` → `IMPLEMENTED_EPISODES/`) and fixes (`fixes/` → `fixed/`).
skills/scaffold-project/templates/REQUIREMENTS.md:3:> **Status:** Living document. Created {{DATE}}. Only shipped (archived) behavior is promoted here; in-flight designs live in `plans/FUTURE_EPISODES/<slug>/DESIGN.md`.
skills/scaffold-project/templates/AGENTS.md:12:  - `plans/FUTURE_EPISODES/<slug>/DESIGN.md`;
skills/scaffold-project/templates/AGENTS.md:13:  - `plans/FUTURE_EPISODES/<slug>/storyboard.svg` (the signed-off 1a thumbnail strip);
skills/scaffold-project/templates/AGENTS.md:14:  - `plans/FUTURE_EPISODES/<slug>/preview.html` (standalone, **~250–400 lines max**, never a production-engine clone);
skills/scaffold-project/templates/AGENTS.md:15:  - marking the item `[Exploring]` in `plans/FUTURE_EPISODES/ideas.md`;
skills/scaffold-project/templates/AGENTS.md:16:  - refreshing `plans/FUTURE_EPISODES/preview-base.html` (rules below).
skills/scaffold-project/templates/AGENTS.md:17:- **`DESIGN.md` is the basis for everything.** Every new `DESIGN.md` starts as a copy of [`plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md`](plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md) and keeps its structure. Stage 2 implements exactly what it specifies, and review checks against it. If implementation must deviate, update `DESIGN.md` first and tell the user.
skills/scaffold-project/templates/AGENTS.md:22:- **Differentiation (1a):** name the 1–3 most similar shipped or in-flight features. Find them through the Feature Catalog in `REQUIREMENTS.md` and `plans/FUTURE_EPISODES/ideas.md`; never crawl `plans/IMPLEMENTED_EPISODES/`. State concretely how this one differs. If the signature moment isn't clearly distinct, raise it as an open question.
skills/scaffold-project/templates/AGENTS.md:29:- **Stage 1 touches design files only.** Leave `ts/`, `tests/`, `index.html`, `styles.css`, `REQUIREMENTS.md` and `plans/IMPLEMENTED_EPISODES/` alone, so a rejected idea leaves nothing behind in the app.
skills/scaffold-project/templates/AGENTS.md:32:- **Every `preview.html` starts as a copy of** [`plans/FUTURE_EPISODES/preview-base.html`](plans/FUTURE_EPISODES/preview-base.html). Never use another feature's preview as a template.
skills/scaffold-project/templates/AGENTS.md:51:  - mark the item `[Implemented]` in `plans/FUTURE_EPISODES/ideas.md`;
skills/scaffold-project/templates/AGENTS.md:54:- **No auto-archival:** the design folder stays in `plans/FUTURE_EPISODES/<slug>/` while it's reviewed and validated.
skills/scaffold-project/templates/AGENTS.md:56:### Archival Gate (`[Implemented]` → `plans/IMPLEMENTED_EPISODES/`)
skills/scaffold-project/templates/AGENTS.md:61:     - `/check-ui plans/FUTURE_EPISODES/<slug> <base-branch> <live-url>`, whenever shipped files changed (outside review of the running app).
skills/scaffold-project/templates/AGENTS.md:67:- **Actions:** move `plans/FUTURE_EPISODES/<slug>/` to `plans/IMPLEMENTED_EPISODES/<slug>/`, and move its index entry between the two `ideas.md` files.
skills/scaffold-project/templates/AGENTS.md:71:## Fixes Workflow (`plans/fixes/` → `plans/fixed/`)
skills/scaffold-project/templates/AGENTS.md:90:- **Archival:** move `plans/fixes/<id>/` to `plans/fixed/<id>/` only on *"Verified, archive the fix"*.
skills/scaffold-project/templates/AGENTS.md:96:- **`plans/`:** feature designs and fixes only (`FUTURE_EPISODES/`, `IMPLEMENTED_EPISODES/`, `fixes/`, `fixed/`).
skills/scaffold-project/templates/AGENTS.md:106:> - update any active `plans/FUTURE_EPISODES/*/DESIGN.md`.
skills/scaffold-project/templates/rules/standards/README.md:12:4. **Checklist:** one checkbox per rule. It is mirrored into `plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md` → *Standards Compliance*.
skills/scaffold-project/templates/rules/standards/README.md:18:- update any active `plans/FUTURE_EPISODES/*/DESIGN.md`.
skills/scaffold-project/templates/plans/FUTURE_EPISODES/ideas.md:10:> - `Implemented`: built; stays here until archival is explicitly agreed, then moves to [`../IMPLEMENTED_EPISODES/ideas.md`](../IMPLEMENTED_EPISODES/ideas.md).
skills/scaffold-project/templates/plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md:3:> **How to use:** Copy to `plans/FUTURE_EPISODES/<slug>/DESIGN.md` with `Status: Exploring`, and keep this structure. Fill §1–6 in **1a**, §7 in **1b**, and §8–10 in **1c**. §11–12 are filled in Stage 2 and review. Links: [preview](./preview.html) · [ideas index](../ideas.md)
skills/scaffold-project/templates/plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md:73:| `/check-ui plans/FUTURE_EPISODES/<slug> <base-branch> <live-url>` (if shipped files changed) | | | Commit built, verdict, smoothness + audio tables, deferred items |
skills/scaffold-project/templates/tests/standards-sync.test.ts:13:  const templateMd = read('plans', 'FUTURE_EPISODES', 'DESIGN_TEMPLATE.md');
skills/scaffold-project/templates/tests/standards-sync.test.ts:52:    for (const area of ['IMPLEMENTED_EPISODES', 'fixed']) {
skills/scaffold-project/templates/tests/standards-sync.test.ts:71:    const lines = read('plans', 'FUTURE_EPISODES', 'preview-base.html').split('\n').length;
skills/scaffold-project/templates/plans/fixes/FIX_TEMPLATE.md:3:> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until it's signed off (*"Fix spec approved"*). Keep it in `plans/fixes/<id>/` after implementation until it's verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).
AGENTS.md:50:- **Immediate Living Design Package on Certification**: As soon as a single idea is certified, create a dedicated kebab-case subfolder under the project's future-ideas directory (e.g., `plans/FUTURE_EPISODES/<slug>/`) containing:
AGENTS.md:55:- **Archive Entire Design Folder on Completion**: Once a feature is implemented and verified, move its entire design directory (`DESIGN.md`, `preview.html`, and any assets) from `plans/FUTURE_EPISODES/<slug>/` to `plans/IMPLEMENTED_EPISODES/<slug>/` (e.g., via `git mv`), update `Status:` to `Implemented`, move its index entry and updated links from `plans/FUTURE_EPISODES/ideas.md` to `plans/IMPLEMENTED_EPISODES/ideas.md`, and promote final shipped behavior to `REQUIREMENTS.md`.
AGENTS.md:56:- **Single Source of Truth (No Spec Drift)**: Keep `plans/FUTURE_EPISODES/ideas.md` as a concise index linking to each `<slug>/DESIGN.md`; let `DESIGN.md` own the pre-build specification; and use relative `./preview.html` and `../ideas.md` links inside `DESIGN.md` so internal links survive archival moves cleanly.
AGENTS.md:61:- **`plans/FUTURE_EPISODES/<slug>/`** (`DESIGN.md`, `preview.html`) for features in flight, archived to **`plans/IMPLEMENTED_EPISODES/<slug>/`**. Fixes go in `plans/fixes/<id>/` and are archived to `plans/fixed/<id>/`.
```

Note: the global rules and SKILL.md used to hardcode an old machine's agents-repo path. A 2026-12-11 follow-up on this branch replaced every live reference with `$AGENT_HOME/agents` (the user sets `AGENT_HOME`; agents stop and ask if it is unset, never guess).
