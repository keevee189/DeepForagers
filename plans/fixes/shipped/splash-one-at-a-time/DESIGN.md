# Fix Spec: Phones: one splash word at a time, in one place (`splash-one-at-a-time`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-29 | Vijay, asked whether to write a card with "one word at a time" in dives on phones: *"sure. very good ideas"*; then: *"also, one splash at a time in one anchored place for mobile is good."*; on the other corner if a label is in the way: *"Yes, other corner"*. Approved 2026-12-29, with the one second of point 4 named in the question: *"Spec approved, both"* |
| 2a — Build & Polish | Complete | 2026-12-29 | Built by Antigravity (Gemini Helium (Medium)) |
| 2b — Checkpoint & Review | PASS | 2026-12-29 | Commit (`fix(splash-one-at-a-time): implemented`): `484f4d3f` · built by Gemini Helium (Medium) · reviewed by Antigravity (Gemini Neon (Medium)), adversary: PASS (0 M, 0 S, 1 N1 listed) |
| Archived | Implemented | 2026-12-29 | Archived to `plans/fixes/shipped/splash-one-at-a-time` via `/ship-build` |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
- **Source:** `20261229-prepare` C.261229010740; caused by `splash-word-free-corner` (C.261226140334), seen by Vijay in his video
- **Bug ID:** C.261229010740
- **Player impact:** `looks wrong · on opening · clears itself · some players`
- **Size:** `S · one drawing file, phones only`
- **Branch:** `daily_feature`
- **Prepared:** 2026-12-29, claude, at `41c59dab`
- **Proof:** unit test (`tests/exhaustive/splash-one-at-a-time.test.ts`), fails at `e5ba3654` (`20261229-feature`): 8 of 18 cases, for example "SPLASH! + WHOOSH!" together and "WHOOSH! moves from 624 to 655 px". With a trial fix all 18 passed

![WHOOSH stands above SPLASH, then lower; Ready stands above WHOOSH, then lower](shots/splash-one-at-a-time-landscape.webp)
*Sideways phone, from Vijay's video · `/?diver=whale&xray=1&test=true` · from 6 s, about 1.8 s from the first to the last picture · `e5ba3654` · 2026-12-29*

## 1. Problem & Root Cause
In a dive on a phone, a second splash word stands above the first and drops into its place when the first disappears (31 px upright, 43 px sideways). "Ready!" is in its first place for only about 0.2 s, so it looks as if it went away and came back lower. Vijay: *"the splash messages are all over. ready comes goes, away , comes back down a bit later"*.

**Cause:** `PhoneSplashes.draw()` in `ts/render/phoneSplash.ts` works out the place of the second word again in every picture, from the word below it. Words live 3 s, but the whale's breaths come every 1.4 s, so they overlap.

**The code is only on `20261229-feature` so far** (merge `e5ba3654`), not on the day branch.

## 2. Proposed Fix & Files Touched
**Agreed with Vijay** (2026-12-29): on phones, one splash word at a time, in one anchored place, in stories and dives. This **replaces point 5 of `splash-word-free-corner`** ("two words at once").

1. **Dives:** every word stands at the bottom right place. Nothing is stacked.
2. **Stories:** one word at a time too. Each story keeps the corner it has now (point 4 of `splash-word-free-corner`). If a label or card is in that place when the word appears, the word takes the other corner and stays there until it is gone, as today. Vijay, 2026-12-29, asked whether it may: *"Yes, other corner"*.
3. **A new word replaces the old one at once,** in the same place, without a pause between them.
4. **Each word shows for at least 1 s.** If a new one comes earlier, it waits until that second is over, and then shows for its full 3 s. Vijay's approval covers this point.
5. Computers and tablets stay as they are, with two places.

**Measured by Claude** (2026-12-29, simulation without a browser, eight dives in the modes typical, deep and sleep, five runs each, 628 words). How soon a second word starts after the first:

| Dive | Words | Gap |
| :--- | :--- | :--- |
| Beaked Whale | "SLURP!" and "Caught …" | none, the same moment, at each of its three catches |
| Seal, Sperm Whale, Weddell, Narwhal, Penguin (sleep) | "Zzz..." or "Microsleep!", then the "💤" word | from 0.1 s |
| Sperm Whale, Narwhal | "SPLASH!", "WHOOSH!" or "Arctic breath!", then the next | 1.4 to 2.8 s |

Without point 4, "SLURP!" would never be seen.

**Found with the trial fix** (Claude, in a scratch copy of `e5ba3654`, only `phoneSplash.ts` changed):
- A word's `life` runs down while it waits. So that "Caught …" still gets its full 3 s, `PhoneSplashes` needs its own clock for the word on the screen, on the scene's time (`timeSec`), and goes on showing it after the popup is gone.
- With a clock of its own, a jump to another chapter must clear the word: when `timeSec` goes back, or forward by more than about 0.6 s.
- The words that a story draws itself (`queue()`) keep the `life` that the story gives them.
- An old word that is still alive after it was replaced must not come back.

**Files:** `ts/render/phoneSplash.ts`, `rules/standards/canvas-callouts-spec.md` (section 1, row 3) and `REQUIREMENTS.md` (*Calm Text Labels & Unified Splash Messages*), both only for phones.

**Out of scope:** highlighting the animal together with its word, and words for the stories without any. Both are new features, for `/ideate`.

## What this change can break
- **Stories:** all that show a splash word, and the eight dives, on phones
- **Elsewhere:** shared code (`ts/render/phoneSplash.ts`), phone viewports only (desktop and tablet unchanged)
- **Sound and smoothness:** no

## Must-run tests
- `npm run test:exhaustive -- tests/exhaustive/splash-one-at-a-time.test.ts` (from `proof.txt`): all eight dives, on `390×844` and `844×390`. Never two words in one picture, and no word changes its place. Fails today: Sperm Whale, Narwhal and Beaked Whale.
- The same test: in the Beaked Whale dive, "SLURP!" shows for about 1 s, then "Caught …" in the same place.
- `npm run test:exhaustive -- tests/exhaustive/splash-word-free-corner.test.ts` still passes.
- `844×390` and `390×844`: `/?diver=whale&xray=1&test=true` from 3 to 12 s: "SPLASH!", "WHOOSH!" and "Ready!" one after another in one place.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — nothing but what is drawn.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** `canvas-callouts-spec.md`: one word at a time on phones is in its table; no bounce with `prefers-reduced-motion`.
- [ ] **Factual claims & telemetry:** N/A — no fact changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-29 | 871/871 essential unit tests; 60/60 exhaustive unit tests (`--unit-only`); `splash-one-at-a-time.test.ts` 18/18; `splash-word-free-corner.test.ts` 7/7; 0 of 56 browser tests (whole suite runs in `/check-daily`) |
| Live browser check (`844×390` & `390×844`) | PASS | 2026-12-29 | `/?diver=whale&xray=1&test=true` on own random port `37741` (stopped by PID): `844×390` (`right: 772, cy: 290`, 564 frames, `multi=[]`, `moved=[]`, 0 errors) and `390×844` (`right: 366, cy: 644`, 566 frames, `multi=[]`, `moved=[]`, 0 errors); `SPLASH! 🌊`, `WHOOSH!`, `Ready!` one after another |
| Local checkpoint commit (`fix(splash-one-at-a-time): implemented`) | PASS | 2026-12-29 | `484f4d3f` on `20261230-splash-one-at-a-time` (from `20261230-feature` `bdd88db4`, already fully synced with `20261230` `319f56ad`) |
| `/check-code 20261230-feature` | PASS | 2026-12-29 | By Antigravity (Gemini Neon (Medium)). Reviewed 42fcdaac; standards read: 1 of 7, not dimensional-rendering-spec.md, episode-pacing-and-continuity-spec.md, episode-platform-and-ux-spec.md, episode-soundscape-spec.md, high-speed-replay-spec.md, x-ray-spec.md; Must-Fix: 0; listed: N1 (`plans/fixes/findings/20261229-splash-one-at-a-time`) |
| `/check-ui plans/fixes/splash-one-at-a-time 20261230-feature http://127.0.0.1:37343` | PASS | 2026-12-29 | By Antigravity (Gemini Neon (Medium)). Reviewed 42fcdaac (built from 42fcdaac); short check; Must-Fix: 0; open: none; results: .reports/shots/20261229-splash-one-at-a-time-check-ui |
