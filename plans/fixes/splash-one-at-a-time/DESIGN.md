# Fix Spec: Phones: one splash word at a time, in one place (`splash-one-at-a-time`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-29 | Vijay, asked whether to write a card with "one word at a time" in dives on phones: *"sure. very good ideas"*; then: *"also, one splash at a time in one anchored place for mobile is good."* *"Spec approved"* → `Implementation Ready` + commit `spec(splash-one-at-a-time): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(splash-one-at-a-time): implemented`): |
| Archived | Pending | | |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
- **Source:** `20261229-prepare` C.261229010740; caused by `splash-word-free-corner` (C.261226140334), seen by Vijay in his video
- **Bug ID:** C.261229010740
- **Player impact:** `looks wrong · on opening · clears itself · some players`
- **Size:** `S · one drawing file, phones only`
- **Branch:** `daily_feature`

![WHOOSH stands above SPLASH, then lower; Ready stands above WHOOSH, then lower](shots/splash-one-at-a-time-landscape.webp)
*Sideways phone, from Vijay's video · `/?diver=whale&xray=1&test=true` · from 6 s, about 1.8 s from the first to the last picture · `e5ba3654` · 2026-12-29*

## 1. Problem & Root Cause
In a dive on a phone, a second splash word stands above the first and drops into its place when the first disappears (31 px upright, 43 px sideways). "Ready!" is in its first place for only about 0.2 s, so it looks as if it went away and came back lower. Vijay: *"the splash messages are all over. ready comes goes, away , comes back down a bit later"*.

**Cause:** `PhoneSplashes.draw()` in `ts/render/phoneSplash.ts` works out the place of the second word again in every picture, from the word below it. Words live 3 s, but the whale's breaths come every 1.4 s, so they overlap.

**The code is only on `20261229-feature` so far** (merge `e5ba3654`), not on the day branch.

## 2. Proposed Fix & Files Touched
**Agreed with Vijay** (2026-12-29): on phones, one splash word at a time, in one anchored place, in stories and dives. This **replaces point 5 of `splash-word-free-corner`** ("two words at once").

1. **Dives:** every word stands at the bottom right place. Nothing is stacked.
2. **Stories:** one word at a time too. Each story keeps the corner it has now (point 4 of `splash-word-free-corner`).
3. **A new word replaces the old one at once,** in the same place, without a pause between them.
4. **Each word shows for at least 1 s.** If a new one comes earlier, it waits until that second is over, and then shows for its full 3 s. Suggested by Claude, because of what was measured (below); Vijay has not answered this point yet.
5. Computers and tablets stay as they are, with two places.

**Measured by Claude** (2026-12-29, simulation without a browser, eight dives in the modes typical, deep and sleep, five runs each, 628 words). How soon a second word starts after the first:

| Dive | Words | Gap |
| :--- | :--- | :--- |
| Beaked Whale | "SLURP!" and "Caught …" | none, the same moment, at each of its three catches |
| Seal, Sperm Whale, Weddell, Narwhal, Penguin (sleep) | "Zzz..." or "Microsleep!", then the "💤" word | from 0.1 s |
| Sperm Whale, Narwhal | "SPLASH!", "WHOOSH!" or "Arctic breath!", then the next | 1.4 to 2.8 s |

Without point 4, "SLURP!" would never be seen.

**Not decided, ask Vijay before *"Spec approved"*:** today a story's word goes to the other corner if a label or card is in its place at the moment it appears; it then stays there. Keep that (Claude's suggestion: a word never lies over a label), or always the same corner, also over a label?

**Files:** `ts/render/phoneSplash.ts`, `rules/standards/canvas-callouts-spec.md` (section 1, row 3) and `REQUIREMENTS.md` (*Calm Text Labels & Unified Splash Messages*), both only for phones.

**Out of scope:** highlighting the animal together with its word, and words for the stories without any. Both are new features, for `/ideate`.

## What this change can break
- **Stories:** all that show a splash word, and the eight dives, on phones
- **Elsewhere:** no
- **Sound and smoothness:** no

## Must-run tests
- New unit test: all eight dives, on `390×844` and `844×390`. Never two words in one picture, and no word changes its place. Fails today: the Sperm Whale and the Narwhal jump.
- The same test: in the Beaked Whale dive, "SLURP!" shows for about 1 s, then "Caught …" in the same place.
- `npm run test:exhaustive -- tests/exhaustive/splash-word-free-corner.test.ts` still passes.
- `844×390` and `390×844`: `/?diver=whale&xray=1&test=true` from 3 to 12 s: "SPLASH!", "WHOOSH!" and "Ready!" one after another in one place.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — nothing but what is drawn.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** `canvas-callouts-spec.md`: one word at a time on phones is in its table; no bounce with `prefers-reduced-motion`.
- [ ] **Factual claims & telemetry:** N/A — no fact changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`844×390` & `390×844`) | | | |
| Local checkpoint commit (`fix(splash-one-at-a-time): implemented`) | | | |
| `/check-code <base-branch> plans/fixes/splash-one-at-a-time` | | | |
| `/check-ui plans/fixes/splash-one-at-a-time <base-branch> <url>` | | | |
