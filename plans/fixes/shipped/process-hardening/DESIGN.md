# Fix Spec: Lifecycle process hardening after the Dec 15–18 refactors (`process-hardening`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-18 | Items discussed one by one with Vijay on Dec 18 and each agreed (decisions below). Vijay: *"i agree with you on the 7 items, lets write it down to another "fix" spec that we will come back to after all the current activities have been merged back into a stable main branch"*. **Parked until** `split-hotties` and `passport-full-rollout` are merged and `main` is stable. | · Unparked once `20261218` merged into `main` (`821a034`). **Approved**, Vijay (Dec 18, 11:37 PM ET): *"spec approved for process-hardening"*. Order: builds **before** `quiz-shuffle-voice-hygiene` (Vijay: *"we will run yours first"*). Builder: Claude.
| 2a — Build & Polish | Done (awaiting review) | 2026-12-19 | Started on Vijay's *"start implementation"* (Dec 18, 11:40 PM ET) |
| 2b — Checkpoint & Review | PASS | 2026-12-19 | Commit (`fix(process-hardening): implemented`): `ccc9c3a` + `agents@8aa3a1a`; fix `agents@9b06e91`. `/check-code` PASS; `/check-ui` N/A — nothing shipped changed |
| Archived | Implemented (archived 2026-12-19) | 2026-12-19 | Vijay: *"verified, archive the fix"* (Dec 18, 11:53 PM ET). Should-Fix → none (no open Should-Fix or accepted Must-Fix in the 2b rows). |

- **Track:** `Process / Tooling` (Track A and Track B: `N/A — no app code; skills, AGENTS/CLAUDE rules, README, one repo test`)
- **Repos:** `$AGENT_HOME/agents` (skills, global `AGENTS.md`) and DeepForagers (`AGENTS.md`, `README.md`, one test, new `plans/merge_gates.md`). Commit both and name both shas in review rows.
- **Source:** Claude's Dec 18 review of the `lifecycle-skills` / `lifecycle-polish` / `skill-handoff-ergonomics` refactor, checked against how the last few features actually ran. Vijay: the refactor *"has been really working well so far"*; these are refinements, not a redesign.

## Decision Log
| Date | # | Decision | Rejected | Why |
| :--- | :-: | :--- | :--- | :--- |
| 2026-12-18 | 1 | Worktree use stays **Vijay's call** for now; add only one safety line: *never switch branches over uncommitted changes you didn't make; stop and ask.* Revisit a full worktree model once tooling settles. | Worktree for every `/ideate` and `/build`, main checkout reserved for Vijay. | Vijay watches features and edits specs live in the main checkout and restarts it freely; a full worktree model felt confusing right now. The safety line alone would have caught Dec 18 (Carbon's uncommitted H3d on `split-hotties-impl`). |
| 2026-12-18 | 2 | The ideate references stop restating git steps and **point to `ideate/SKILL.md` → *Final spec merge & handoff***. | A literal two-line match. | `33c1fb9` (Dec 18) made spec branches auto-`-d` after a clean merge — the agreed process — but updated only `SKILL.md` and global `AGENTS.md`. The two references still say "ask before `git branch -d`". One source of truth stops the next drift. |
| 2026-12-18 | 3 | When a build plan changes mid-way (builder, gate, phase order, scope), add **one Decision Log line** to `DESIGN.md` before continuing. Default for phased work stays **phased development + a review per phase**. | A mandatory `## Phases` table in `/build`. | Dec 18: Vijay moved `split-hotties` to one full Claude review at the end because Claude was out of compute (a one-time exception), but the spec still says per-phase "Neon → Opus gate" and 2a "Not started". The gap was the unrecorded plan change, not missing machinery. |
| 2026-12-18 | 4 | Every open **Should-Fix** from `/check-code` and `/check-ui`, and every **Must-Fix the user accepts** at the retry cap, becomes a **deduped `Exploring` card** (micro or fix, per the micro README rules) **before archival**. *"Drop it"* from Vijay is the only exception (recorded in the row). `/check-weekly` gains a triage step for `Exploring` cards older than 7 days (fix or abandon). `plans/fixes/ui-issues/` stays as history only. | Triage at archive (card / log / drop); log-only. | The passport quiz-header clip was a check-ui Should-Fix on Dec 18, archived the same morning, and resurfaced only by chance. Vijay: *"any of those should fixes should be also created either as a "fix" or a "micro" fix before the archival happens"*; *"we can periodically (once a week) go through those and decide if we will fix or abandon them"*. |
| 2026-12-18 | 5 | Enforce agent ports in two layers: (a) a line in `check-ui/SKILL.md` and the README run section (agents use their own port; record whose server was used), (b) a repo test that fails an **active** (non-`shipped/`, non-`abandoned/`) `DESIGN.md` review row citing `:8123` unless it says `per Vijay`. | Written rule only. | Three check-ui rows (Dec 15–16: `kame-hands-free-voice`, `local-chat-history`, `audio-off-icon-permanent`) ran on `:8123`. Likely cause: `README.md:98,131` gives `npm start` → `:8123` as *the* URL, and `check-ui` (unlike `check-weekly` / `dispatch-fixes`) never names the ports. Vijay: *"I was under the impression all the agents are using their own ports. So we have to fix this."* |
| 2026-12-18 | 6 | `/ship-build merge-gate` appends a record to `plans/merge_gates.md`; new **`/ship-build merge-main`** fast-forwards `main` to the day branch on Vijay's explicit *"merge to main"*, only after a `PASS` gate on the exact tip; push only if his words include push. Global Guardrail #3 is reworded to match. Vijay stops merging `main` by hand. | Keep manual `main` merges with no record. | No record exists of which sha was gated before `main` moved this week. Vijay: *"I sometimes manually merge, that is why there is no record. Lets also create a clean process and i will not do this manually"*; approved loosening Guardrail #3 as worded below (*"sure"*). |
| 2026-12-18 | 7 | **No process change** for the stalled micro queue; the pause was deliberate while three big rewrites landed. The batch runs as a benchmark once things settle. `project-summary-skill` stays the planned morning nudge. | A `/check-weekly` stale-card stopgap. | Vijay: *"i was waiting for you as well as the process to settle"*. The pre-benchmark card cleanup is a chore, not part of this spec (see §5). |
| 2026-12-18 | — | **Rename sync:** every `/ship` and `ship/SKILL.md` reference now reads `/ship-build` and `ship-build/SKILL.md` (Modes B/C become `/ship-build merge-gate` and `/ship-build merge-main`). | Keep `/ship`. | The skill was renamed on Dec 18 (`agents@c395d91`) because Claude Code's built-in `/ship` shadows a custom skill with that name. Spec text only; no decision changed. |
| 2026-12-19 | — | **Phase 2a build notes (plan detail, no decision changed).** (a) Built on new day branch `20261219` cut from `402c8a4` (Vijay: *"start implementation and we will start tomorrow's daily branch for that work"*); agents repo on `20261219-process-hardening`. (b) #5's test checks only **filled** rows (non-empty Result cell) under `Review` / `Verification` headings, so planned rows and history notes that mention `:8123` don't trip it. (c) #4 also updates `check-ui/SKILL.md`'s re-check hand-off, which wrote to `plans/fixes/ui-issues/` too, so the two skills don't contradict. (d) The stale-card triage sits in `check-weekly` Phase 3's report. (e) `plans/merge_gates.md` starts empty; earlier merges are not backfilled. (f) The guardrail has one source: `~/.claude/CLAUDE.md` is a symlink to `$AGENT_HOME/agents/AGENTS.md`. | Testing every row; leaving `ui-issues` in `check-ui`. | Keeps the rule precise and every rule in one place (Process checklist). |
| 2026-12-19 | 6 | **2b Must-Fix (check-code): Mode C records on the day branch before the fast-forward, and each new day branch is cut from `main`.** As first built, the `merge-main` record was committed on `main`, which would leave `main` with a commit the day branch lacks and block the next `--ff-only`. Tonight's hand-made merge commit `821a034` had the same effect, so `main` was merged into `20261219` (`3585be0`, tree unchanged) so tomorrow's `merge-main` can fast-forward. Fixed in `agents@9b06e91`. | Record on `main` after the merge; allow merge commits on `main`. | Keeps `main` a pure fast-forward of gated day branches. |

## 1. Problem & Root Cause
After the lifecycle-skills refactor (Dec 17) the flow works, but real runs from Dec 15–18 exposed six small gaps and one stale-doc drift: an inherited dirty main checkout (#1), contradicting ideate references (#2), unrecorded mid-build plan changes (#3), Should-Fixes lost at archive (#4), agents testing on Vijay's port (#5), and `main` merges with no gate record (#6). Evidence for each is in the Decision Log row of the same number.

## 2. Proposed Fix & Files Touched

### #1 Branch-switch safety line
- `$AGENT_HOME/agents/AGENTS.md` (Core Guardrails): add *"Never switch branches (`git switch`/`checkout`) over uncommitted or untracked changes you did not make in this session; stop and ask. Before stopping for any reason with work in progress, WIP-commit it on your own branch."*
- `ideate/SKILL.md`, `build/SKILL.md`, `ship-build/SKILL.md`: at each step that switches branches, reference that guardrail in one clause (no restated text).

### #2 ideate references
- `skills/ideate/references/fix-feature-spec.md:25` and `skills/ideate/references/episode-spec.md:34`: replace the merge/"ask before `git branch -d`" clause with *"then run the **Final spec merge & handoff** step in `ideate/SKILL.md`"*. No git commands in the references.

### #3 Plan changes get logged
- `build/SKILL.md` Phase 2a: *"If the build plan changes after sign-off (builder, review gate, phase order or scope), add one Decision Log line (date, change, why, user's words) to `DESIGN.md` before continuing. For phased specs, keep the 2a row current (`In progress (<phase>)`)."*
- Global `AGENTS.md` Guardrail #5 (Approvals): extend "Log every sign-off" to "every sign-off and every agreed plan change".

### #4 Should-Fixes become cards before archive
- `ship-build/SKILL.md` Mode A, new prerequisite step before `git mv`:
  1. Collect open Should-Fix items from the `/check-code` and `/check-ui` rows and reports, plus user-accepted Must-Fix items.
  2. **Dedupe:** search open `plans/fixes/*/` and `plans/fixes/micro/*/` for a card covering the same defect; link it instead of creating one.
  3. Create each new card with `Status: Exploring` (micro card if it meets `plans/fixes/micro/README.md` criteria, else `plans/fixes/<id>/` from `FIX_TEMPLATE.md`), carrying the repro, `file:line` and suggested fix from the review.
  4. Record in the archived spec's review row: `Should-Fix → <card ids>` (or `dropped by <user>`).
  Archival stays blocked until every item is carded, linked, or explicitly dropped.
- `verify-build/SKILL.md` §4: user-accepted Must-Fix items go to cards per the above (replaces "go into `plans/fixes/ui-issues/<date>/report.md`"); `ui-issues/` becomes history only.
- `check-weekly/SKILL.md`: add a triage step listing `Exploring` cards older than 7 days with a one-line summary each, for Vijay's fix-or-abandon call.
- DeepForagers `plans/fixes/micro/README.md`: note that review-born cards start `Exploring` and carry a `Source:` line (`<spec> /check-ui <date>`).

### #5 Ports
- `check-ui/SKILL.md`: *"The `<live-url>` must be your own agent port (see the repo's `AGENTS.md`); use another port only if the user names it, and record whose server it was in the review row."*
- DeepForagers `README.md` run section: add *"Agents: run `PORT=<your port> node --env-file-if-exists=.env dist-server/server.js` (ports in `AGENTS.md` → Local Servers); `8123` is Vijay's."*
- DeepForagers test (extend `tests/standards-sync.test.ts` or add `tests/review-rows.test.ts`): scan active `plans/**/DESIGN.md` (exclude `shipped/`, `abandoned/`) review tables; fail any row containing `:8123` without `per Vijay`.

### #6 Merge record and `/ship-build merge-main`
- `ship-build/SKILL.md` Mode B (`/ship-build merge-gate`): after reporting, append one line to `plans/merge_gates.md` and commit it as `chore(merge-gate): <day-branch> <PASS|FAIL>`:
  `| <date time> | <day-branch> | <sha tested> | npm test <p>/<t> | test:ui <p>/<t> | check-ui <verdict> | <PASS|FAIL> |`
- New Mode C, `/ship-build merge-main` (trigger: the user's explicit *"merge to main"*, never implied by a green gate):
  1. Read the last `plans/merge_gates.md` row: it must be `PASS`, and its sha must equal the day-branch tip ignoring the gate-record commit itself; otherwise stop and re-run the gate.
  2. Check that the main checkout is clean and the branch switch is safe (#1).
  3. `git switch main && git merge --ff-only <day-branch>` (stop if not fast-forwardable; never create a merge commit unless the user asks).
  4. Append `| <date time> | main ← <day-branch> | <sha> | merged (ff) |` to `plans/merge_gates.md` on `main` and commit it.
  5. Push only if the user's words included push; otherwise stop with a Next Steps line.
  6. Verify with `git merge-base --is-ancestor <day-branch> main` before reporting.
- Global `AGENTS.md` / `~/.claude/CLAUDE.md` Guardrail #3: reword *"never merge into `main` yourself"* → *"merge into `main` only via `/ship-build merge-main`, on the user's explicit 'merge to main', after a `PASS` gate on the exact tip, fast-forward only; never push without explicit OK."*
- Lifecycle router table in global `AGENTS.md`: add `merge-main` to the Ship row.
- DeepForagers: create `plans/merge_gates.md` with the table header.

### #7 No change
Nothing to build. See §5 for the related pre-benchmark chore.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- `N/A — no app UI or state change.`
### Track B — Visual, Simulation & Standards Retrofit
- `N/A — no rendering or standards change.` (`tests/standards-sync.test.ts` must still pass; #5 may extend it.)

### Process checklist
- [x] Every rule lives in exactly one place; other files point to it (#2's lesson).
- [x] Global `AGENTS.md` and `~/.claude/CLAUDE.md` copies stay in sync (both carry the guardrails).
- [x] Antigravity and opencode read the same skill files (`$AGENT_HOME/agents/skills/`); nothing Claude-only is added to shared skills.
- [x] Dry-run each changed flow on paper in the PR notes: spec approval + merge, archive with 2 Should-Fixes (one duplicate), gate → merge-main with a stale gate (must refuse), `:8123` row in an active spec (test fails), the same row with `per Vijay` (test passes).

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (`543/543`) | 2026-12-19 | Phase 2a; includes `tests/review-rows.test.ts` (4 cases) |
| Paper dry-runs (Process checklist) | PASS | 2026-12-19 | (1) Spec approval: both ideate references now defer to `ideate/SKILL.md` → Final spec merge & handoff (auto `-d`). (2) Archive with 2 Should-Fixes, one duplicate: Mode A step 2 links the existing card, cards the other, and the row reads `Should-Fix → <ids>`. (3) `merge-main` after a stale gate: Mode C step 1 sha ≠ tip, so it stops and re-runs Mode B. (4) `:8123` row: unit case fails; with `per Vijay` it passes. | |
| Local checkpoint commit (`fix(process-hardening): implemented`) | | | DeepForagers sha + `agents@<sha>` |
| `/check-code 20261219 plans/fixes/process-hardening` | PASS | 2026-12-19 | Reviewed `ccc9c3a`, `agents@8aa3a1a`; first pass PASS AFTER FIXES (Must-Fix 1: `merge-main` record on `main` blocks the next fast-forward), fixes verified at `agents@9b06e91` + `20261219@3585be0`. Self-review: Claude built and reviewed (Antigravity queued behind this spec). Deferred: none; Should-Fix → none |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-19 | Process/docs + one repo test; no app code |

## 5. Related, out of scope: pre-benchmark micro-card cleanup
Before the next local-agent batch (benchmark), reconcile micro-card status against git: e.g. `font-floor-iguana-thermometer` is already implemented (`96c2b01`, in the day branch) but still `Approved` with a half-filled review record; re-check line references on the rest after the Dec 15–18 file splits (paths still resolve, line numbers likely drifted). This is a chore, not part of this spec.
