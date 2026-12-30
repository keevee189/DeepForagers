# Fix Spec: The big splash word gets a free corner on phones (`splash-word-free-corner`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-28 | Vijay, after `bug-run --prepare`, with the pictures of the trial fix: *"Approve 0334"*. Places agreed in `--qualify` the same day (section 2) |
| 2a — Build & Polish | Implemented | 2026-12-29 | `bug-run --fix` (`20261229-bugs-1`) |
| 2b — Checkpoint & Review | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | Commit (`fix(splash-word-free-corner): implemented`): `407b8325` |
| Archived | Archived (PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md)) | 2026-12-29 | Merged directly into `20261229-feature` by `bug-run --fix` |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
- **Source:** `20261226-wrap` C.261226140334
- **Bug ID:** C.261226140334
- **Player impact:** `blocked · on opening · clears itself · some players`
- **Size:** `L · shared drawing code, every story with a big word uses it`
- **Branch:** `daily_feature`
- **Prepared:** 2026-12-28, claude, at `aa0bfb86`
- **Suggestion:** approve, the agreed places work in the stories, tried out in a scratch copy. The dives are the part to look at most closely after the build (*Not looked at* in section 2)
- **Proof:** unit test (`tests/exhaustive/splash-word-free-corner.test.ts`, draws whole frames), all 7 cases fail at `aa0bfb86`: *"JAWS READY! is covered by 'Ring Size'"*, *"NO FLINCH! is covered by 'Bill teeth • worn on left', 'Gills • warm water'"*, *"Water push! is covered by '3 hearts • copper blood', 'Giant nerve • jet trigger'"*, *"GILLS SHUT! is in the middle of the screen, at 343 to 501 of 844"*. With the trial fix all 7 pass

![Upright phone: red frame, the numbers card covers the word today; green frame, the word in its agreed place](shots/splash-word-free-corner-phone.webp)
*390×844 · red: Dolphin chapter 2 (7.5 s), Hammerhead chapter 2 (7 s) · green: the agreed place in Hammerhead, Humboldt squid, Coral, Dolphin*

![Sideways phone: red frame, labels cover the word today; green frame, the word in its agreed place](shots/splash-word-free-corner-landscape.webp)
*844×390 · red: Hammerhead chapter 2 (7 s), Humboldt squid chapter 4 (20.5 s) · green: the agreed place in the same stories*

*X-Ray on · app code as at `3cc7fdd2` · 2026-12-28. The green ones are trial pictures from a scratch copy, with the place set by hand for each picture. By the rule below, "Water push!" sideways with X-Ray on goes to the top left instead, because the label "Light organs" touches the bottom right place*

## 1. Problem & Root Cause
On phones, labels or the small numbers card lie on top of the big splash word for up to 3 s. Seen with X-Ray on, in every story that draws its word itself, on both phone screens:

| Story | Word | Covered by | Screen |
| :--- | :--- | :--- | :--- |
| `hammerhead_breath_hold` ch. 2 | GILLS SHUT! | a label, about two thirds | 844×390 |
| `hammerhead_breath_hold` ch. 2 | GILLS SHUT! | the numbers card, its edge | 390×844 |
| `dolphin_mud_ring` ch. 2 | JAWS READY! | the numbers card, about half | 390×844 |
| `sailfish_invisible_sword` ch. 2 | NO FLINCH! | a label, the "N" | 844×390 |
| `humboldt_squid_double_life` ch. 4 | Water push! | two labels, the tops of the letters | 844×390 |
| `coral_spawning` ch. 3 | UPWARD SNOW! | a label, a corner | both |

**Still there at `aa0bfb86`** (no app code changed since `3cc7fdd2`), shown by the proof.

**Cause:**
- `drawCuttlefishKineticBadge()` (`ts/render/episodesShared.ts`) and `drawOctopusBadge()` (`ts/render/episodes/deepTinyLife/shared.ts`) call `drawFrameSplash()` while the story is being drawn. The labels (`_flushSceneLabels()`) and the small card (`drawPhoneOnlySmallCard()`) come later in `ts/renderer.ts` and are drawn on top. The word does not know where they will be, and they do not know about the word.
- Words that go through `_drawPopups()` in `ts/renderer.ts` are drawn after the labels and avoid them, but use the same places in the middle.
- The word is always centered: `drawSplashText()` ignores the place it is given (`_cx`). On a sideways phone `drawFrameSplash()` also measures it at 22 px, but it is drawn at 32 px, so its box is reckoned too small.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-28, --qualify): on phones the word goes into a free corner, away from the action. The approval covers only this. Vijay: *"bottom right feels right for landscape"*, *"can we either do 350px from top left or from bottom right, depending on where there is less activity"*, and after the pictures above *"Yes, write the card"*.

| Screen | Normal place | If an animal, a label or a card is there |
| :--- | :--- | :--- |
| Upright phone | bottom right, 200 px from the bottom | top left, 350 px from the top |
| Sideways phone | bottom right, 100 px from the bottom | top left, 100 px from the top |
| Desktop and tablet | as today | as today |

- The distance is to the middle of the word. The pictures had 24 px to the side, and 72 px at the right on a sideways phone, so that the word stays clear of Kame.
- The word chooses its place **once** and stays there until it is gone.
- No label fades out or moves because of the word.

The green pictures at the top show these places. Sailfish was tried as well: bottom right is free on both screens.

**The fix, for phones only** (`isUprightPhone` or `isLandscapePhone`; everything else keeps today's code path):
1. **Drawn last.** A story's own word is not drawn at once but queued: a new `deferSplash(text, life, obstacles)` on `EpisodeRenderContext`, called in `drawCuttlefishKineticBadge()` and `drawOctopusBadge()` just before `drawFrameSplash()`. It returns true on phones. `_drawPopups()` already runs after the labels and cards: it draws the queued words together with the pop-ups, so it must not return early when there are no pop-ups. The same text is queued only once (Brine Pool sends "Salt shock!" both ways).
2. **What is in the way:** the HUD obstacles, the placed labels, the spotlight badge, the boxes the story passes, and `shownCanvasExclusions(ep, …)`. On a sideways phone the side card counts only while it shows (`sideCardAlpha() > 0.02`). Touching means overlapping; no extra margin, or "LOCKED!" (Swordfish, sideways) finds no place.
3. **Which corner first: a short list of stories** instead of tracking animals. Bottom right first, except top left first in:
   - both screens: the five of `LOW_FLOOR_EPISODES`, and `dolphin_mud_ring`, `coral_spawning`, `cuttlefish_hypnosis`, `iguana_cold_dive`
   - sideways only: `thresher_whip` (the fish are at the bottom right), `blue_whale_gulp` (the krill)

   If the first corner is taken, the other one. If both are taken, the first one, on top of what is there.
4. **Once:** the place is kept by the word's text until the word has been gone for 0.6 s, or the screen size changes.
5. **Two words at once:** in a story, the second takes the other corner. In a dive the animal is in the middle and reaches the top left place, so words of a dive stay at the bottom right and the second stands directly above the first.
6. **Size:** 22 px upright, 32 px sideways, as drawn today, measured at the size it is drawn. Sideways, a long word such as "Caught Whiptail Grenadier Shoal (2/3)!" gets smaller, down to 22 px, to stay within half the width less 72 px. At 32 px it lay over the animal's head.
7. **The old low-seabed rule goes** (parameter `lowFloor` of `drawFrameSplash()`, from [`low-seabeds`](../../features/shipped/low-seabeds/DESIGN.md), *"Below the small card"*, 2026-12-26): only phones used it, and the places agreed on 2026-12-28 replace it. In those stories the word stands in open water at the top left. `isLowFloorEpisode()` itself stays, others use it.

**Files:**
- `ts/render/phoneSplash.ts` (new): queue, choice of the place, drawing. `ts/renderer.ts` may have at most 2020 lines and has 2007, so the logic does not fit there.
- `ts/renderer.ts`: `deferSplash` in `episodeRenderCtx`, the call in `_drawPopups()`. Two tests build a bare renderer without its fields, so call it with `?.` there.
- `ts/render/episodesShared.ts`: `drawSplashText()` uses the `cx` it is given and can take a font size; `drawCuttlefishKineticBadge()`; `drawFrameSplash()` loses `lowFloor`.
- `ts/render/episodes/deepTinyLife/shared.ts`: `drawOctopusBadge()`
- `ts/pwa.ts`: `/dist/render/phoneSplash.js` in `SHELL_PRECACHE_URLS`
- `tests/low-seabeds.test.ts`: *"big words go just below the small card, away from the animals"* tests the old rule: remove it, the proof replaces it.
- `rules/standards/canvas-callouts-spec.md`: row 3 of the table in section 1 (places on phones, no more *just below whatever fills the top spot*)
- `REQUIREMENTS.md`: the paragraph *Calm Text Labels & Unified Splash Messages*

**Tried in a scratch copy** (points 1 to 6; point 7 was not removed there):
- Every big word of the stories, X-Ray on, on both phone screens: each one readable, none over the animal it is about. X-Ray off, sideways: Hammerhead, Humboldt squid, Iguana, Larvacean, Mantis Shrimp, Octopus, Sailfish, Swordfish, Thresher, Whale Fall, all fine.
- Unit tests: 841 passed, 4 failed: the precache list, the two bare-renderer tests (all named above), and one that only needed `plans/`, which the copy did not have.
- Trial code, as a help only: `/data/agent-home/scratch/claude/20261228-splash-corner/trial.diff`.

**Not looked at:**
- **Dives with points 5 and 6** (two words, smaller long words). A first trial without them had "SLURP!" and "Caught …" on top of each other in the Beaked Whale's dive; that is why they are there.
- Whale Fall upright: its only word, "Deep-Sea Hagfish", comes by chance and did not come there.
- X-Ray off: the other stories sideways. Upright pictures without X-Ray were taken for the ten stories above, but not looked at.
- Manta, Hydrothermal Vents, Vertical Migration (`dvm`), Orca and Bubble Net showed no big word in a whole run (checked sideways).

**What could go wrong:**
- A label that comes after the word may lie under it for up to 3 s. This is accepted: the word stays readable, and no label moves for it.
- Brine Pool, sideways: the word touches the lower edge of the "BRINE" sign by about 5 px; its text stays readable. The story does not report its signs, and the top left has one too. Accepted.
- "SEABED TOUCHDOWN!" (Brinicle, upright) touches the ice column with its little ice cube. Accepted.

**Out of scope:** desktop and tablet, the replay signs, the words themselves.

## What this change can break
- **Stories:** all that show a big word, and the eight dives
- **Elsewhere:** Kame and his speech bubble, the voice panel and the chapter title share the bottom of the phone screen with the word
- **Sound and smoothness:** no

## Must-run tests
- `npm run test:exhaustive -- tests/exhaustive/splash-word-free-corner.test.ts` (from `proof.txt`)
- `tests/low-seabeds.test.ts`, `tests/scene-labels.test.ts`, `tests/sim-hero-divers.test.ts`, `tests/sim-hud-xray.test.ts`, `tests/pwa.test.ts`
- `844×390` and `390×844`, X-Ray on and off: the six rows of the table in section 1. The whole word can be read for as long as it shows, and it does not jump. Start at the story's chapter 1: the moments shift by a few seconds.
- `844×390` and `390×844`: a whole dive of the Beaked Whale (`/?diver=beaked_whale&xray=1&test=true`, "SLURP!" with "Caught …") and of the Sperm Whale (`/?diver=whale&xray=1&test=true`): two words never overlap, and long words keep off the animal's head.
- 1280×800 and 768×1024: Hammerhead chapter 2, unchanged.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — nothing but the place of a drawn word.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** `canvas-callouts-spec.md`: the new places are in its table; at most two words at once; no bounce with `prefers-reduced-motion`.
- [ ] **Factual claims & telemetry:** N/A — no text changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-29 | 7/7 proof, 861/861 unit tests pass |
| Live browser check (`1280×800` & `390×844`) | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | After-fix shots captured by bug-builder |
| Local checkpoint commit (`fix(splash-word-free-corner): implemented`) | DONE | 2026-12-29 | `407b8325` |
| `/check-code 20261229-feature plans/fixes/shipped/splash-word-free-corner` | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | Merged directly into `20261229-feature` |
| `/check-ui plans/fixes/shipped/splash-word-free-corner 20261229-feature <url>` | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | Merged directly into `20261229-feature` |
