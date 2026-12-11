# Fix Spec: Two-Pass Text Review for New Episodes (`text-review-gates`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-07 | Vijay: *"so two stage testing. 1. post 1c where most of the static text can be validated 2. post check-code, pre check-ui, we can do a quick generate text and make sure any edits refinements are needed and can use that final copy and let check-ui finish a more rigorous round"* |
| Fix Spec | Approved | 2026-12-07 | Vijay: *"i agree on pass 2 before check-code. I did not think of it. fix spec approved"*. Open questions 2 and 3 taken as the suggested answers. |
| Implemented | Done | 2026-12-07 | Commit (`fix(text-review-gates): implemented`): see git log on `20261207-text-review-gates` |
| Archived | Done | 2026-12-07 | Vijay: *"verfied. archive the fix"*. Moved `plans/fixes/` → `plans/fixes/shipped/` |

- **Track:** `Track B — Visual / Simulation / Retrofit` (process and test tooling; no visible app change)
- **Governing standards:** [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md) (callout text), [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md) (spotlights, fact cards, Gemini chips)

**Depends on:** [runtime-text-guard](../runtime-text-guard/DESIGN.md) (the runtime text catalog), merged first.

### Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-07 | Two passes: a paper review of the episode's own copy at 1c, then a generated review of what really shows on screen in Stage 2 | One review at the end only; one at 1c only | 1c can check most wording early and cheaply. Only the running code shows the text that shared code adds (the source of all 71 leaks found on 2026-12-07). |
| 2026-12-07 | Pass 2 runs after tests pass and **before** the Stage 2 checkpoint commit | After `/check-code`, before `/check-ui` (Vijay's first idea) | A wording fix after `/check-code` would change code it already passed. Vijay agreed. |
| 2026-12-07 | Q2 (Humboldt squid Copy Deck) dropped | Amending Ep 22 | Ep 22 is already implemented and archived (`plans/episodes/shipped/episode-22-humboldt-squid`). Its text gets covered by the leak-fix thread instead. |
| 2026-12-07 | Q3: fixes produce a `text-review.md` only when they change visible wording, and only for the experiences they touch | Always; never | Suggested answer, accepted with the spec. |
| 2026-12-07 | **Deviation:** the runtime collector now also calls `stepSpotlight` (as `app.ts` does each frame). Collectors moved to `tests/fixtures/runtime-text-collect.ts` so the test and the tool share them | Leaving the collector as shipped | The trial run showed only the first spotlight of each chapter: without `stepSpotlight` it never expired. 184 more spotlight lines are now checked; no new identity leaks. |
| 2026-12-07 | Story Dock cards (103 `hud.setStory` calls in `app.ts`), target fact cards and canvas callouts are **not** collected; their Copy Deck rows are listed for `/check-ui` to read on screen | Extracting them now | A large refactor of `app.ts`; needs its own fix spec. |
| 2026-12-07 | The 1c copy lives in a new **Copy Deck** section in `DESIGN.md`, not a separate `text-support.md` | A separate file per episode | Keeps `DESIGN.md` the single source of truth, as `AGENTS.md` requires. The Stage 2 file is generated, so it can be separate. |

## 1. Problem & Root Cause
On 2026-12-07 the new runtime text guard found 71 lines of wrong text already shipping (for example "Antarctic Surface" in the narwhal's Gemini card, "Fluke Effort" for seals and fish). UX was reviewed carefully, but nobody read all the words. Two causes:

1. **The episode's own copy is first written as code.** The template asks for the narration script (§10), organ pills (§8), callouts (§9) and claim wording (§4) at 1c. It never asks for the exact text of the 12 spotlights, Story Dock beats, fact cards, Gemini starter chips or Gemini guide notes, so that text first appears in Stage 2 and is never reviewed on its own.
2. **Shared code adds text the episode never wrote** (HUD zone names, Gemini scene card, glide tooltip, sonar line). It exists only when the code runs, so no paper review can catch it.

## 2. Proposed Fix & Files Touched

### 2.1 Pass 1 — Copy Deck review at 1c
- Add **§10b Copy Deck** to `DESIGN_TEMPLATE.md` (Part C). One table row for every line the episode will show, other than narration (§10) and pills and callouts (§8–§9), which already have tables:
  `Where (spotlight ch.n #k / Story Dock beat / fact card <target> / Gemini chip / Gemini note / mission card) | Exact text | Claims used (C#)`.
- Every number and fact in it must cite a §4 row marked `Use` or `Hedge`, with the same hedged wording.
- **Copy review before "Spec approved":** read every line of §8, §9, §10 and §10b against §4, plus a fresh-eyes pass by a reviewer told to hunt for wrong-animal or wrong-place words, unhedged claims, and tone or reading-level slips. Record the result as a row in the Sign-Off Log notes, and its fixes in the Decision Log.
- **Stage 2 rule:** the code uses Copy Deck text word for word. If the wording must change, update §10b first (same rule as the rest of `DESIGN.md`).

### 2.2 Pass 2 — generated text review in Stage 2
- New script `npm run text-review -- <episode-id> <design-folder> [<out-file>]` writes `plans/episodes/<slug>/text-review.md` from the runtime catalog, **with real numbers** (the catalog masks them as `#`; here numbers are what we check). One section per chapter, then the shared text.
- Each line is marked:
  - `✓` matches a Copy Deck, pill, callout or narration line;
  - `NEW` is on screen but in no §8–§10b table (usually shared-code text, which is exactly what needs a human read);
  - `MISSING` is in the Copy Deck but never shows on screen.
- **When it runs:** after typecheck, build and tests pass, before the Stage 2 checkpoint commit (Decision Log).
- Vijay reads it, any edits go into §10b and the code, and the file is regenerated until he is happy. That final file is the copy `/check-ui` checks against.

### 2.3 Review skills
- `check-ui` step 7 (on-screen science) also checks the screen against the episode's final `text-review.md` and Copy Deck, where they exist. The skill lives in the shared agents repo (`/home/antigravity_users/agents/skills/check-ui/`), which is outside this repo and needs its own commit.

### Files touched
- `plans/episodes/DESIGN_TEMPLATE.md`: §10b Copy Deck; copy-review note in the 1c sign-off row; `text-review.md` row in §12 Verification Record; `text-review.md` in the folder's file list.
- `AGENTS.md`: add the Copy Deck to the 1c contents and the copy review to the 1c sign-off; add the Stage 2 text-review step; list `text-review.md` as a Stage 2 output.
- New `tests/tools/text-review.ts` (CLI), `tests/fixtures/text-review.ts` (pure review builder), `tests/text-review.test.ts`; `text-review` script in `package.json`.
- `tests/fixtures/runtime-text-collect.ts` (collectors moved out of `tests/runtime-text.test.ts`, plus `stepSpotlight`); `tests/fixtures/runtime-text.catalog.txt` (+184 spotlight lines).
- `README.md`: the two text commands.
- `tests/standards-sync.test.ts`: no change needed.
- Shared skill: `check-ui` SKILL.md step 7 (separate repo).

### Open questions (resolved 2026-12-07, see Decision Log)
1. **Where Pass 2 sits.** Vijay suggested after `/check-code` and before `/check-ui`. The catch: any wording fix after `/check-code` changes code that `/check-code` already reviewed, so it would need a `/check-code` re-check on the new commit. **Suggestion:** run Pass 2 right after typecheck, build and tests pass, and **before** the Stage 2 checkpoint commit. Then both reviews see the final copy, and no re-check is needed. If `/check-code` itself later forces a text change, regenerate the file then.
2. **Humboldt squid (Ep 22).** Its 1c is already approved without a Copy Deck. **Suggestion:** add §10b to its `DESIGN.md` as a small amendment before its Stage 2 starts, since it is next in line.
3. **Fixes and Hero Divers.** Should fixes that change visible text also produce a `text-review.md`? **Suggestion:** only when a fix changes or adds visible wording, and only for the experiences it touches.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- `N/A — no app UI, routing or state change`.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** No rendering, timing or narration change. Copy Deck rows keep the `≤ 32` character pill and callout limits and the `≤ 5` word story-beat badge rule.
- [ ] **Factual claims & telemetry:** Every Copy Deck line cites a §4 row marked `Use` or `Hedge`.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | Pass | 2026-12-07 | 368/368 |
| Trial run: `npm run text-review -- <a shipped episode>` gives a readable file with real numbers and correct `✓` / `NEW` / `MISSING` marks | Pass | 2026-12-07 | Sailfish (no Copy Deck, so all `NEW` as expected): 12 spotlight badges, Gemini chips and prompt, ranges like `2–3 m`. It surfaced a new leak: the badge `Dark Flank Flash (C4)` shows a claim ID on screen (for the leak-fix thread). Marking logic covered by `tests/text-review.test.ts`. ~13 s. |
| Local checkpoint commit (`fix(text-review-gates): implemented`) | | | Clean git tree before review |
| `/check-code 20261207-runtime-text-guard plans/fixes/text-review-gates` | PASS | 2026-12-07 | Reviewed cf75535; Must-Fix: 0; Should-Fix fixed after review (negative-number ranges in `text-review.md`); deferred: update shared `check-ui` step 7 (agents repo, before archival); §8 backtick strings make the planned list noisy; ≥ 8-char substrings of narration count as `✓` |
| `/check-ui …` | N/A | 2026-12-07 | Nothing shipped changed (tests, docs and tooling only) |
