# Fix Spec: The big splash word gets a free corner on phones (`splash-word-free-corner`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | | Places agreed with Vijay 2026-12-28 (section 2). `bug-run --prepare` writes the proof and settles what is open |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(splash-word-free-corner): implemented`): |
| Archived | Pending | | |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
- **Source:** `20261226-wrap` C.261226140334
- **Bug ID:** C.261226140334
- **Player impact:** `blocked · on opening · clears itself · some players`
- **Size:** `L · shared drawing code, every story with a big word uses it`
- **Branch:** `daily_feature`

![Upright phone: red frame, the numbers card covers the word today; green frame, the word in its agreed place](shots/splash-word-free-corner-phone.webp)
*390×844 · red: Dolphin chapter 2 (7.5 s), Hammerhead chapter 2 (7 s) · green: the agreed place in Hammerhead, Humboldt squid, Coral, Dolphin*

![Sideways phone: red frame, labels cover the word today; green frame, the word in its agreed place](shots/splash-word-free-corner-landscape.webp)
*844×390 · red: Hammerhead chapter 2 (7 s), Humboldt squid chapter 4 (20.5 s) · green: the agreed place in the same stories*

*X-Ray on · app code as at `3cc7fdd2` · 2026-12-28. The green ones are trial pictures from a scratch copy, with the place set by hand for each picture*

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

**Cause** (code read at `3cc7fdd2`):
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

**Files:** `ts/render/episodesShared.ts` (`drawFrameSplash`, `drawSplashText`, `drawCuttlefishKineticBadge`), `ts/render/episodes/deepTinyLife/shared.ts`, `ts/renderer.ts` (`_drawPopups`), perhaps `ts/render/hudLayout.ts`; row 3 of the table in `rules/standards/canvas-callouts-spec.md`; `REQUIREMENTS.md` where it names the word's place.

**Still open, for `--prepare`:**
- **How the word knows that an animal is there.** The app knows its labels and cards, but not every animal. In Coral and Dolphin the animals are low, and top left is right. `LOW_FLOOR_EPISODES` (`ts/render/hudLayout.ts`) lists other stories (electric ray, mantis shrimp, whale fall, black smokers, brinicle) and has its own rule for the word there, from [`low-seabeds`](../../features/shipped/low-seabeds/DESIGN.md): settle whether that rule goes. A short list of stories, or of words, may be enough. The feature `story-camera` will know the places of the animals later; do not wait for it.
- **The other words.** Only the five stories above were tried in the new places. Take a picture of every big word on both phone screens, also those of `_drawPopups()`, and two words at once.
- **The proof:** probably `unit`: the word's box on 844×390 and 390×844 is in the corner, and touches neither the labels nor the card given to it.

## What this change can break
- **Stories:** all that show a big word
- **Elsewhere:** Kame and his speech bubble, the voice panel and the chapter title share the bottom of the phone screen with the word
- **Sound and smoothness:** no

## Must-run tests
- To be written with the proof in `--prepare`.
- 844×390 and 390×844, X-Ray on: the six rows of the table in section 1. The whole word can be read for as long as it shows, and it does not jump.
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
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`) | | | |
| Local checkpoint commit (`fix(splash-word-free-corner): implemented`) | | | |
| `/check-code <base-branch> plans/fixes/splash-word-free-corner` | | | |
| `/check-ui plans/fixes/splash-word-free-corner <base-branch> <url>` | | | |
