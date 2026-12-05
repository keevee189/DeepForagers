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
**Names (settled 2026-12-04):** `grill-this` → **`check-code`**, `audit-me` → **`check-ui`** (see the Decision Log below).

**Redefinitions:** the full text lives in the skills themselves (`/home/antigravity_users/agents/skills/check-code/SKILL.md`, `check-ui/SKILL.md`, created 2026-12-04). In short:
- **`check-code` (inside):** `/check-code <base-branch> [feature-folder]`. Reads the diff against `DESIGN.md`, `REQUIREMENTS.md`, `AGENTS.md` and all standards. 7 checks: correctness, spec fidelity (incl. science claims in code), standards (working checklist, quoted clauses), code-level performance, tests (coverage), complexity, security & data (when touched).
- **`check-ui` (outside):** `/check-ui <feature-folder> <base-branch> <live-url>`. Diff-blind (names-only pre-flight, fresh build). At `1280×800` and `390×844`, 8 checks: built to spec, layout & rendering, 60 Hz smoothness (graded table), errors, controls parity, metered audio (+ listen list), on-screen science, regression smoke pass. Findings are repro reports.
- **Shared:** Must-Fix / Should-Fix / Nice-to-have; verdict `PASS` / `PASS AFTER FIXES` / `FAIL`; paste-ready review row; re-check mode.

**Files touched:**
- Shared skills (one copy, also used by Antigravity): `/home/antigravity_users/agents/skills/grill-this/`, `/home/antigravity_users/agents/skills/audit-me/` (rename the folders and update the `SKILL.md` name, description and body); `scaffold-project` templates that mention them.
- The shared global rules `/home/antigravity_users/agents/AGENTS.md` §8 (review gate). `~/.claude/CLAUDE.md` and `~/.gemini/config/AGENTS.md` are both symlinks to it, so one edit covers Claude and Antigravity; that folder is its own git repo.
- This repo:
  - `AGENTS.md` (archival gate, fixes workflow, review row);
  - `plans/FUTURE_EPISODES/DESIGN_TEMPLATE.md`;
  - `plans/fixes/FIX_TEMPLATE.md`;
  - any active `plans/FUTURE_EPISODES/*/DESIGN.md` and `plans/fixes/*/DESIGN.md` that name the skills;
  - `tests/standards-sync.test.ts` (see the risk below).
- Memory note `review-skills-rename-idea` (mark done).

**Risk:** `tests/standards-sync.test.ts` checks the "`/grill-this` review row" in every folder archived from 2026-12-03 on. It must accept **both** names (old for already-archived folders, new from now on), or the suite goes red. Don't rewrite archived `DESIGN.md` files.

**Decision Log (ideation, 2026-12-04):**
- **Names:** `check-code` (inside) / `check-ui` (outside). Rejected: `inspect-code` / `inspect-ui` ("Inspect Zoom" is already an app feature, and the last fix was `hero-inspect-zoom`), `*-review-inside/outside` (long), plain `code-review` (clashes with the built-in skill). Why: the user's own words were "check the code" and "check the UI".
- **Rollout:** create the two as **new** skills next to `grill-this` / `audit-me` first and trial them; switch the gate docs, templates, `CLAUDE.md` §8 and `standards-sync` later, then retire the old skills. User: *"Let's create them as two new skills first."* Done 2026-12-04 in `/home/antigravity_users/agents/skills/check-code/` and `check-ui/`. Antigravity sees them through the `~/.gemini/config/skills` symlink to the same folder (open question on Antigravity loading closed).
- **Gate switch in this repo (2026-12-05, after the Ep 10 trial):** `AGENTS.md`, `DESIGN_TEMPLATE.md` §12, `FIX_TEMPLATE.md` and `tests/standards-sync.test.ts` now name `/check-code` (always) and `/check-ui` (whenever shipped files changed). The archive check needs a final-`PASS` `/check-code` row and still accepts the `/grill-this` rows of folders archived before the switch. The process text and templates may no longer name the retired skills (test-enforced). User: *"lets change it here. whole point is to make the whole process work with the new skills"*. Same day, on the user's *"yes."*: the shared global rules (`/home/antigravity_users/agents/AGENTS.md`, linked as `~/.claude/CLAUDE.md`) §8 and the `scaffold-project` skill (SKILL.md, the `AGENTS.md`, template and `standards-sync` templates) were switched too, and §9's day-branch merge gate gained `/check-ui --merge main <live-url>`. A fresh scaffold passes its 7 tests. The user commits that repo. Then, on *"yes pls go ahead"*: the old `grill-this` / `audit-me` skill folders were deleted (recoverable from that repo's git until committed), and both skills now name their arguments in words instead of `$n` placeholders (fixes T5; agent-neutral for Antigravity). The `ep22-humboldt` worktree still carries the old text and will need that resolved when it merges.
- **Science claims:** both skills check. `check-code` checks every claim string and number in the diff, including ones the UI rarely or never shows, and flags claims with no row. `check-ui` checks what reaches the screen, including rare states and text assembled at display time. Source verification stays in 1a. User: *"We should verify wherever we can."*
- **Tests:** coverage is the goal. A missing test for a risky logic/state path that a unit test can reach is **Must-Fix** (the review proposes the test). Visual, audio and feel gaps are **Should-Fix**, handed to `check-ui`. Rejected: all missing tests Must-Fix (pushes hollow tests).
- **Verdicts:** `PASS` / `PASS AFTER FIXES` / `FAIL`, shared by both. `PASS AFTER FIXES` is not a pass: archival stays blocked until a **re-check** of only the Must-Fix items plus what changed since the reviewed commit (`check-ui`: repros plus smoke pass) upgrades the row to PASS with both commits ("Reviewed abc123, fixes verified at def456"). `FAIL` needs a full re-review. Rejected: always re-run in full (slow); trust fixes without a re-check (too loose).
- **Standards reading:** read all of `rules/standards/` in full once per run, build a working checklist from each standard's checklist section plus the feature's DESIGN.md Standards Compliance section, review against it, and quote the full text for every finding. No stored summary file (it would drift silently). Rejected: reading only standards the diff touches (misses indirect breaks).
- **`check-ui` is diff-blind:** live URL plus `DESIGN.md`, `REQUIREMENTS.md` and `rules/standards/` only. Findings are repro reports (viewport, state, steps, expected vs actual, screenshot), not `file:line`, and a short regression smoke pass always runs.

- **Security & data (Q5):** `check-code` gets a 7th check that applies only when the diff touches the server/proxy, service worker, chat/LLM, stored data, URL parsing or HTML insertion: secrets stay server-side, LLM/untrusted text rendered as text, URL params validated, stored data falls back cleanly, proxy input limits, versioned SW cache. A leaked secret or injection is Must-Fix. A dedicated security review (e.g. Claude Code's `/security-review`) is only *suggested*, never required. User: *"Lets make /security-review a suggestion as it may only be available on Claude."*
- **Agent-neutral:** the skills and the process must work the same in Claude and Antigravity. User: *"I also want these skills and process to be generic across Claude and Antigravity."* So: no agent-specific tools are required (`check-ui` uses whatever browser automation the agent has, and stops if there is none); agent-only features are suggestions only; the skills, the global rules and the repo's `AGENTS.md` each exist once and are shared by both agents.

- **`check-ui` pre-flight:** takes the base branch (`/check-ui <feature-folder> <base-branch> <live-url>`). Before testing it proves, by **names only**, that the branch matches the feature (the folder's `DESIGN.md` changed, the slug is in commit subjects, something outside `plans/` changed), then runs the project's build and hard-reloads, recording "built from <sha>". User: *"it can do a brief git diff to see if the changes done in the current branch correspond to the feature spec"*. Rejected: reading diff content (anchors the tester on the changed area and breaks the blind review).

- **DESIGN.md code references in `check-ui`:** read DESIGN.md for behaviour; skip file/function names and file mappings and never open those files. Rejected: a separate code-free spec (two spec files would drift). File names alone are a small bias.

- **Smoothness in `check-ui`:** absolute 60 Hz target. Per chapter, ~10 s of rAF frame times with no tool actions; score = share of *time* in frames ≤ 17 ms. `≥ 99 %` Excellent, `90–99 %` OK (Should-Fix below 95 %), `< 90 %` Poor = Must-Fix; any stall `> 100 ms` is Must-Fix regardless. A comparison sample on an unrelated episode rules out a throttled rig ("not measurable here"). Reported as a per-chapter table. User: *"60 hz rendering … 50% of the time, it is really bad, if it is 90% ok, not bad. 99% it is fantastic."* Rejected: thresholds relative to another episode only (no absolute bar).

- **Audio in `check-ui`:** metered, not heard. An injected script wraps the standard audio APIs (analyser on the destination, narration clip events) and samples ~10×/s, giving a per-chapter audio table that flags silent gaps, clipping, loudness jumps and a too-loud bed, narration cut-off or overlap, sound that won't stop (pause, exit, after the chime) and audio that never starts. What needs ears goes into a "Listen checks for you" list that never counts as passed. Checked against past audio bugs in git history: sparse soundscape gaps, bed too loud (`a483c83`), narration cut short by chapter clocks (`34ae53f`), narration across pause/2× (`6e56756`), cue preemption (`8fe787a`), quiet-gated chime (`1d0aed5`), stale cached audio (`528e867`, via failed/odd requests). All but "sounds right" are meter-detectable. Rejected: audio as listen-only (user: *"We had quite a few of them in our episodes"*).

- **When the reviews run:** once at the end of every Phase 2 (episode Stage 2 or fix implementation), after the final build and checkpoint commit. `check-code` always; `check-ui` whenever shipped files changed (its pre-flight decides by file names and reports "N/A — nothing shipped changed" otherwise). Then a re-check after fixes. Not during design stages and not after every development step. User: *"Yes exactly after the final build."* Rejected: `audit-me`'s "whenever UI changed" (misses shared-code breaks); running after every Phase 2 activity (too slow, re-tests half-built work).

- **Merge mode (`check-ui --merge <base-branch> <live-url>`):** the rule is *every sign-off build, not every build*. Feature mode runs at the end of Phase 2; merge mode runs on the clean build of any merge about to be approved (the §9 day-branch merge gate, or a fix merged straight into a branch): smoke pass plus a short walk of each merged feature (found by names only from changed `DESIGN.md` paths) with errors, smoothness and audio, looking hardest where features meet. Row goes to the project's merge record (e.g. the day worklog). User: *"a code merge counts as a change in code that will trigger builds for testing and a logical place for us to run the check-ui"*, then *"i like your recommendation better, lets go with it"*. Rejected: running on every `npm run build` (dozens per feature, and a build cannot trigger a skill).

- **Platform & UX checklist (done 2026-12-04, uncommitted):** `episode-platform-and-ux-spec.md` gains §2 Pre-Ship Platform & UX Checklist (9 items, one per §1.1–1.9), so all 7 standards now own a checklist. Each item names how it is verified (*Code* = `check-code` + tests, *UI* = `check-ui`). `DESIGN_TEMPLATE.md` §11.5 already had the same 9 items; it gained the same hints and a note that it mirrors §2. `standards-sync` passes (7/7). User: *"pls go ahead"*.

**Open items:**
1. Trial both on a real change **in both Claude and Antigravity**, then decide the gate switch (clean cut vs aliases) and its timing. The switch also adds `check-ui --merge` to the §9 day-branch merge gate in the shared global rules. It must land after the Ep 22 Humboldt worktree and `atlas-narrow-zoom-label-clearance` merge, since both name `/grill-this` and touch `AGENTS.md`. `standards-sync` must then accept either name in the review row.

**Trial findings (Episode 10 Giant Larvacean run, branch `20261204-episode-10-giant-larvacean`):**
- T1 (1a): `DESIGN_TEMPLATE.md` §12 Verification Record still names `/audit-me` and `/grill-this`. The trial episode's own §12 was switched by hand to `/check-code` and `/check-ui`; the template changes with the gate switch.
- T2 (1a): `tests/standards-sync.test.ts` requires a `` `/grill-this `` review row in every folder archived from 2026-12-03. The trial episode will carry a `` `/check-code `` row instead, so the test must accept either name **before** this episode is archived, even if the full gate switch waits.
- T3 (Stage 2, `check-code`): the diff from the merge-base includes earlier commits that are not part of the feature, because the branch was cut from the review-skills spec commit (`d5c5aa2`). The skill does not say how to scope the review to the feature. Proposal: an optional `--since <sha>` argument, or a rule to drop commits whose subjects don't name the feature `<slug>`, with the dropped commits listed in the report.
- T4 (Stage 2, `check-code`): worked as designed. It found 3 real Must-Fix bugs that tests and the browser check had missed: flow running backwards, snow teleporting, and a bare floor depth against the spec. Re-check mode (Must-Fix items plus `git diff <reviewed-sha>`) was quick and gave the right row. Minor: the arguments line printed literally as `` `$1` = `<base-branch>` `` (no substitution), while `check-ui` got substituted values. See T5.
- T5 (Stage 2, `check-ui`): **argument placeholders are off by one.** The harness substitutes positional arguments counting from `$0`, so `/check-ui <folder> <base> <url>` rendered as feature-folder = `20261204` and base-branch = the URL. The run used the intended mapping by hand. Fix: number the placeholders from `$0` in both skills, or name them in prose only (`<feature-folder>` …) and drop the `$n`.
- T6 (Stage 2, `check-ui` audio): the in-app browser cannot inject a script before page load, and the page builds its audio graph at load, so the meter saw nothing. Headless Chrome driven over the DevTools protocol (`Page.addScriptToEvaluateOnNewDocument`; Node 22's built-in `WebSocket`, no Playwright needed) worked. The skill should name that fallback. Also: sample the analyser at least every 20–40 ms with a matching window (`fftSize 2048` ≈ 43 ms), because a 100 ms sampler misses 20 ms ticks, and log every source start (`OscillatorNode`/`AudioBufferSourceNode`) so "not scheduled" and "too quiet to hear" can be told apart.
- T7 (Stage 2, `check-ui` smoothness): every 10 s sample held exactly one ~83 ms frame, including the unrelated comparison episode, in step with the browser tool's 10 s `wait` polling. The comparison-sample rule caught it as rig noise. Also, never run the headless audio meter at the same time as frame sampling: CPU contention produced 100–117 ms stalls that vanished on a quiet machine. The skill should say to take frame samples alone.
- T8 (Stage 2, `check-ui`): a **false Must-Fix from the rig**. The first audio pass sampled every 100 ms and reported soundscape gaps of 10–31 s. A rerun with 20 ms sampling and source-start logging showed cues every 4–7 s at about +14 dB over the bed, with half density after the chime as specified, so the finding was withdrawn. Lesson for the skill: before reporting a silent gap, check source starts against the meter (T6), and report the method with any audio Must-Fix. Real findings were Should-Fix only: the Flow readout was shortened from the approved wording, the floor zone pill read Twilight at `1,000+ m`, and spotlight rings slide under side cards.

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
| Review with the renamed skill (`/check-code <base-branch>`) | | | Must-fix items resolved? |
