# Fix Spec: Weekly Whole-App Check (`global-ui-audit-and-guards`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).
>
> The folder id is kept from Antigravity's first draft (b41a24b) so existing links still work. The scope has changed: this spec now covers only the weekly check. The in-repo guards moved elsewhere (see §2.4).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-06 | First draft by Antigravity from [claude_review.md](../../code_reviews/20261206/claude_review.md); reworked by Claude after ideation with Vijay |
| Revisit | Next up | 2026-12-07 | Vijay: *"lets just record these in our design documents and we can revisit them first thing tomorrow"*. Top priority on 2026-12-07, after the `20261206_claude_review_fixes` work. |
| Implemented | Pending | | Commit (`fix(global-ui-audit-and-guards): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State` (process and skill only; no shipped code changes)
- **Governing standards:** none changed. The weekly walk *checks* all of `rules/standards/*.md` on screen, through `check-ui`'s checklist.

### Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-06 | Run the whole-app check **once a week**, about **30 minutes** of active running | Every feature gate; daily | Vijay: *"Once a week. So it is ok for it to be 30 minutes of active running."* The per-feature gates already run every day. |
| 2026-12-06 | Run it **manually** for now; automate only once it has proven useful | Scheduled from day one | Vijay: *"until we reach some kind of understanding of the utility of this task, i want to run in manually"* |
| 2026-12-06 | Each week, pick **2–3 heroes + 2–3 deep stories**, chosen by **how much they rely on shared code**, plus everything new that week | A fixed hero list; random picks | Vijay: *"we can even choose them based on how much of the common code is used to define them"*. Experiences that fall back to shared defaults are where the Dec 6 leaks happened. |
| 2026-12-06 | Keep a **ledger** of past runs, so each pick also weighs time since an experience was last checked, and rarely seen ones come up too | Picking only by shared-code reliance | Vijay: *"maintain a record of what episodes were tested in the past … also test the ones that are not so common, purely based on data"* |
| 2026-12-06 | The candidate-picking step is **part of the skill's definition**, run at the start of every weekly check | Picking by hand each week | Vijay: *"this whole thing should be added to the definition of that skill"* |
| 2026-12-06 | A **new global skill `check-weekly`**, not a `--sweep` mode on `check-ui` | `check-ui --sweep`; Antigravity's name `check-global-ui` | Picking candidates and tracing findings to `file:line` both need to read code, and `check-ui` is strictly code-blind. The walk itself stays code-blind (see §2.1 Phase 1). The name says when it runs. |
| 2026-12-06 | Wrong-species and wrong-place **text** is caught by a test at every build ([runtime-text-guard](../../fixed/runtime-text-guard/DESIGN.md)), not by the weekly walk | Relying on the weekly walk | A test catches it the day it's introduced. The walk is for what a test can't see. |

## 1. Problem & Root Cause
The Dec 5–6 adversarial review ([claude_review.md](../../code_reviews/20261206/claude_review.md)) found bugs that passed both `/check-code` and `/check-ui`. Both gates look only at the current feature, and these bugs lived in **shared code** that the feature reused:
- 18 of 24 deep stories borrow a hero diver that isn't their own animal (`recommendedDiver` in `ts/episodes.ts`: 9 borrow `whale`, 9 borrow `seal`). That's how shallow, warm-water episodes ended up showing `Polar Surface` and `Bull Sperm Whale`.
- Heroes with few branches of their own fall into sperm-whale defaults in `ts/simEngine.ts` (sonar, spermaceti cooling) and `ts/chatContext.ts` (`0% Lungs`).
- `SHELL_CACHE` wasn't bumped across several shipped features (`ts/pwa.ts`).

No gate ever looks again at an older experience after shared code changes underneath it. Some of the failures are visual or physical (a dolphin hovering in mid-air, a creature under the Story Dock, overlays stacking, stale cached files), and only a person using the app sees those.

## 2. Proposed Fix & Files Touched

### 2.1 New global skill `check-weekly`
Lives only in the shared skills folder (`~/.claude/skills/check-weekly/SKILL.md`, the `keevee189/agents` repo). It is never copied into this repo. It stays generic: everything specific to DeepForagers lives in the repo's config file (§2.2), so the skill works for any project that has one.

**Invocation:** `/check-weekly <live-url>`. Run it manually once a week on the day branch, after that day's merges.

**Budget:** about 30 minutes of active running. If it runs over, cut in this order: the rotating slot's phone pass, then the deep stories' phone passes, then defer the remaining picks to next week (and record that in the ledger).

```mermaid
flowchart LR
  P0["Phase 0 · Pick<br/>~3 min · names & counts only"] --> C{"Vijay confirms<br/>or swaps picks"}
  C --> P1["Phase 1 · Walk<br/>~22 min · code-blind"]
  P1 --> P2["Phase 2 · Trace<br/>~4 min · reads code"]
  P2 --> P3["Phase 3 · Record<br/>~1 min · report + ledger"]
```

**Phase 0 — Pick the week's candidates (part of the skill, every run)**
1. Read the config (§2.2) and the ledger (§2.3). Record `HEAD` and the last run's commit from the ledger.
2. **New this week (always included, not part of the 5):** `DESIGN.md` folders under `plans/` that changed since the last run's commit (`git diff --name-only`, names only).
3. **Score every other hero and deep story:** `score = 2·E + S + T`.
   - **E, shared-code reliance (0–3):**
     - *Hero:* how often the shared engine checks for it by name (count of `'<id>'` in the config's engine file), ranked against the other heroes. Bottom third = 3, middle = 2, top = 1. The default diver, which the fallbacks are written for, gets 0.
     - *Deep story:* +1 if it borrows a hero that isn't its own animal; +1 if that hero's home habitat differs from the episode's (for example a polar diver in a tropical or shallow scene); +1 if it is never named in one of the config's HUD or Gemini files, so it shows only shared defaults there.
   - **S, staleness (0–4):** weeks since it was last checked, from the ledger, capped at 4. Never checked = 4.
   - **T, touched (0 or 2):** 2 if this week's changes touched a shared file (names only, from the config's list) and E ≥ 1.
4. **Pick:** the top 2 heroes and top 2 deep stories by score, plus **1 rotating slot**: the experience not checked for the longest time, whatever its score. Ties go to the one checked least often.
5. **Show the pick table** (experience, E, S, T, score, reason) and **wait for Vijay to confirm or swap**. This is the manual step he asked for. Once the pick is trusted, a scheduled run can skip it.

Phase 0 reads only file **names**, **counts** of ID strings, and the config and ledger. It never reads the code's logic, so the walk that follows stays unbiased.

**Phase 1 — Walk (code-blind, follows `check-ui`'s rules)**
Use the rules in `check-ui/SKILL.md` by reference: fresh build, hard reload, the two viewports, the smoothness measurement with a comparison sample, metered audio, the report tiers. Don't duplicate them.
- **New this week:** a full `check-ui` feature walk at `1280×800` and `390×844`, plus where the feature meets the rest of the app (Gemini, HUD, Atlas pin, screensaver, Story Archive).
- **The 5 picks:** at `1280×800`, chapters 1–4, `X` X-Ray, one fact card, Gemini (`G`), `Esc` order, Back. At `390×844`, chapter 1 only.
- **Identity check, on every experience walked:** the HUD zone pill, the brand or header line, the Gemini header and intro, and sonar or telemetry labels all name **this** animal and **this** place. Each Cut or Refuted claim from its `DESIGN.md` Science Claims Table is absent.
- **Shared features, once per run:** overlays stacked (`?` → `G` → `Esc` × 3; Field Guide + `G`), Tab order from page load, cache version (the service worker's reported cache name vs. the last run's), and console and network errors throughout.

**Phase 2 — Trace (reads code, after the walk only)**
For each Must-Fix and Should-Fix, find the root cause at `file:line`. Then mark whether it **escaped**: would an existing test, `/check-code` or `/check-ui` have caught it at the time? If not, suggest the test that would have.

**Phase 3 — Record**
- Write the report to `plans/code_reviews/<YYYYMMDD>_weekly/report.md`: picks with scores, findings by tier with steps to reproduce and `file:line`, the smoothness and audio tables, and the "Listen checks for you" list.
- Add one ledger row (§2.3).
- The report doesn't block anything. Findings become fix specs under `plans/fixes/` as usual.

### 2.2 Project config (new, in repo): `plans/code_reviews/weekly/CONFIG.md`
A short, human-edited file the skill reads in Phase 0:
- **Where the IDs live:** `DiverSpecies` and `RareEpisodeId` in `ts/types.ts`; borrowed diver: `recommendedDiver` in `ts/episodes.ts`.
- **Engine file** for hero reliance: `ts/simEngine.ts`.
- **HUD and Gemini files** for deep-story reliance: `ts/ui/controllers.ts`, `ts/chatContext.ts`.
- **Shared files** for T: `ts/simEngine.ts`, `ts/ui/controllers.ts`, `ts/chatContext.ts`, `ts/app.ts`, `ts/renderer.ts`, `ts/pwa.ts`, `ts/episodes.ts`, `ts/divers.ts`.
- **Default diver** (E = 0): `whale`.
- **Home habitat** of each hero and each deep story, one word each (polar / temperate / tropical / deep / shallow), taken from the `REQUIREMENTS.md` catalog.

### 2.3 Ledger (new, in repo): `plans/code_reviews/weekly/LEDGER.md`
One row per run:

`| Date | Commit | New this week | Picks (score) | Must / Should / Pre-existing | Escaped | Minutes |`

**Usefulness review:** after 4 runs, look at the Escaped column. If it's 0 every week, the check isn't earning its 30 minutes: shrink it or stop it. If it keeps finding escaped bugs, put it on a schedule (the Phase 0 confirmation step becomes optional).

### 2.4 Moved out of this spec
- `Record<RareEpisodeId, …>` maps → Fix 9 on `20261206_claude_review_fixes` ([DESIGN.md](../../code_reviews/20261206/DESIGN.md)).
- `SHELL_CACHE` bump and its test → Fix 6 on the same branch.
- The cross-species and cross-place runtime **text** guard → [runtime-text-guard](../../fixed/runtime-text-guard/DESIGN.md).

### 2.5 Small `check-ui` tightening (global skill)
Add the **identity check** from Phase 1 to `check-ui`'s feature walk (check 7, on-screen science). It takes about 10 seconds per walk and would have caught the Ep 24, Ep 23 and Ep 10 leaks.

### 2.6 Docs
- `AGENTS.md`: a short "Weekly whole-app check" section saying when to run `/check-weekly` and that it complements `/check-code` and `/check-ui`.
- Both skill edits are committed and pushed in the `keevee189/agents` repo, so the work and home computers both get them.

### 2.7 Week-1 baseline (from the 2026-12-06 count on `20261206_claude_review_fixes`)
Count of `'<diver>'` in `ts/simEngine.ts`: narwhal 9, weddell 10, beaked_whale 15, leatherback 17, whale 17 (default), seal 19, penguin 28, bluefin_tuna 30. Every deep story is named about 27 times across the shared files, because they all go through the same if-chains, so the name count can't tell them apart. That's why the deep-story E uses borrowing and habitat instead. `hydrothermal` is never named in `ts/ui/controllers.ts`.

Suggested first picks: **Narwhal**, **Leatherback**, **Hydrothermal**, **Mantis Shrimp** (tropical reef borrowing the polar elephant seal), and in the rotating slot **Manta Ricochet** (sunlit reef borrowing the sperm whale). Beaked Whale, Bluefin, Dolphin, Coral and Larvacean are being fixed this week, so they fall under "new this week".

### Open questions
1. Is `check-weekly` the right name?
2. Should the ledger and reports live under `plans/code_reviews/`, or in a new `plans/weekly_checks/`?

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** `N/A — no app code changes`. The walk itself checks deep-link and `localStorage` state.
- [ ] **Idempotency & Re-Entry:** `N/A — no app code changes`. The walk checks Back and re-entry.
- [ ] **History & Focus Hygiene:** `N/A — no app code changes`. The walk checks `Esc` order, overlay stacking and Tab order.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no shipped code, narration or rendering changes.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Dry run: Phase 0 on the current branch reproduces §2.7's ranking | | | |
| Dry run: full `/check-weekly http://127.0.0.1:8123`, timed | | | Must finish in ≤ ~30 min; first ledger row written |
| `npm run typecheck && npm run build && npm test` | | | Only `AGENTS.md` and docs change; `tests/standards-sync.test.ts` stays green |
| Local checkpoint commit (`fix(global-ui-audit-and-guards): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/global-ui-audit-and-guards` | | | |
| `/check-ui …` | | | `N/A — nothing shipped changed` |
