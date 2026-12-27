# Fix Spec: Atlas on phones: the page moves until the whole card shows (`atlas-card-moves-into-view`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-25 | *"lets add that as a low priority improvement"*, *"12,13,14,15,1 all get a low priority treatment and when 1 is fixed they all should resolve themselves"* (`bug-run --qualify`) |
| 2a — Build & Polish | Completed | 2026-12-27 | Fixed F1, F6, F7, F9; F5 left out and listed (mouse hover on phone-sized window, outside tap-scroll scope) |
| 2b — Checkpoint & Review | PASS | 2026-12-27 | Bug run `20261227-bugs-1`, merged there as `f375021` |
| Archived | Done | 2026-12-27 | Vijay: `/bug-run --merge` |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `20261224-map-card-button-cut-off-phone` F1, F5, F6, F7 and F9
- **Player impact:** looks wrong · using a feature · stays · some players
- **Prepared:** 2026-12-25, claude, at b1fd979

![The map card runs below the screen](shots/atlas-card-moves-into-view-landscape.jpg)
*`667×375` · `/?atlas=americas_hawaii`, scroll 120 px, tap Narwhal · after the tap · 2026-12-24, seen again at `861×384` on `b1fd979`*

## 1. Problem & Root Cause
Low priority: *"this is harmless"*, the user can scroll. Five small things about the same card:

| Finding | Where | What happens |
| :--- | :--- | :--- |
| F1 | Map, sideways phone | After tapping a pin, the button or the whole card is below the screen: 6 of 6 pins at `861×384`, not scrolled; upright 0 of 13 |
| F5 | `Depth`, phone-sized window with a mouse | The sperm whale's button is cut: 11 px at `412×915`, 81 px at `390×844` |
| F6 | `Depth`, `390×844` | The page moved after the first tap, so a second tap on the same spot closes the whale's card instead of starting the dive |
| F7 | `Depth`, turning the phone | The open card's button can be below the screen afterwards; depends on the scroll position |
| F9 | `Depth`, `1024×768` | The card stops at the very edge, without the 8 px gap phones have (measured: 0.5 px over it) |

- Cause of F1, confirmed: `Depth` moves the page after a tap (`_scrollCardIntoView`, `ts/ui/depthColumn.ts:613`). The map does that only for the keyboard (`ts/ui/controllers/expeditionAtlas.ts:1126`), not for a tap, and `scroll-margin: 8px` was scoped only to `.atlas-depth-wrap:not(.has-fixed-card) .atlas-preview-card`.
- Cause of F5, found: on a phone-sized window with a mouse (`412×915`, `390×844`), hovering over the sperm whale opens the card via `pointermove` → `_select(entry)` (`ts/ui/depthColumn.ts:311`), which does not scroll the page (scrolling on mouse hover would move the icon out from under the pointer and trigger `mouseleave` close). Fixing it would need viewport-clamped card placement rather than tap-scroll, so per §2 it is left out and listed.
- Cause of F7, found: `DepthColumnController.syncLayout` (`ts/ui/depthColumn.ts:154`) and `ExpeditionAtlasController.syncLayout` (`ts/ui/controllers/expeditionAtlas.ts:756`) re-positioned the open card on resize/rotation without calling `_scrollCardIntoView()`.
- Cause of F9, found: `styles/10-depth-column.css:269` applied `scroll-margin: 8px` only under `.atlas-depth-wrap:not(.has-fixed-card)`. At `1024×768`, `fixedCard` is true, so the card had `scroll-margin: 0` and stopped at `-0.5 px` at the top edge.
- **Found:** F5 (`Depth`, phone-sized window with a mouse: hovering sperm whale cuts button by 11.5 px at `412×915` and ~70 px at `390×844`); was there before → listed

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-25, --qualify): after a tap, the page moves until the whole card shows; the other four are solved with it. Vijay: *"lets add that as a low priority improvement"*, *"12,13,14,15,1 all get a low priority treatment and when 1 is fixed they all should resolve themselves"*. The approval covers only this.

- The map uses the same movement as `Depth` after a tap, with the same 8 px gap and without animation under `prefers-reduced-motion`. Also after turning the phone with a card open.
- **They may not all solve themselves.** F6 comes *from* the page moving, so the fix for F1 can bring it to the map: a second tap on the same spot soon after the first must not close the card. Check each of the five. If F5, F6, F7 or F9 needs more than a small change, leave it out and give it a row on the findings list.
- Files: `ts/ui/controllers/expeditionAtlas.ts`, `ts/ui/depthColumn.ts`, perhaps the card's `scroll-margin` in `styles/`.

## Must-run tests
- `tests/ui/atlasPreviewCardContract.ts`, touch, `861×384`: after tapping Narwhal and two other pins, the whole card is on screen. Fails today.
- `tests/ui/atlasPreviewCardContract.ts`, touch, `861×384`: a second tap on the same spot does not close the card.
- `861×384` and `667×375`, map: tap Narwhal and two other pins; the button is visible and starts the dive.
- `390×844`, `Depth`: tap the sperm whale twice on one spot. `412×915` turned to `915×412` with its card open. `412×915` with a mouse on it. `1024×768`: tap Penguin after scrolling down.
- `412×915`, map: tapping a pin moves the page no more than today.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** Omitted optional flags (`null`/`undefined`) preserve existing user state (`localStorage`, active toggles) rather than resetting to `false`. (N/A, no flags or stored settings touched)
- [x] **Idempotency & Re-Entry:** Firing a route, action, or `popstate` for the *already active* experience preserves in-flight state (chapter, elapsed progress). (a second tap keeps the card open)
- [x] **History & Focus Hygiene:** Subsidiary/overlay transitions avoid flooding browser history and move focus out of newly hidden elements. (N/A, no history or focus change)
- [x] **Panel-Swap Consistency:** When an action swaps one floating panel for another, align anchor offsets (`bottom`/`right`), surface tone, and width transitions. (N/A, no panels swapped)

### Track B — Visual, Simulation & Standards Retrofit
N/A — nothing drawn changes

### Track C — Process / Tooling (replaces A and B)
N/A — app code

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-27 | 844/844 unit tests + `atlas-cluster-tap-and-card` UI smoke contract (including new `assertCardScrollsIntoView`) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-27 | Antigravity on `:35943` (`shots.mjs` on `390×844`, `844×390`, `1280×800` + Playwright Must-run checks on `861×384`, `667×375`, `412×915`, `1024×768`) |
| Trial (`Process / Tooling` only) | N/A | 2026-12-27 | app code |
| Local checkpoint commit (`fix(atlas-card-moves-into-view): implemented`) | Done | 2026-12-27 | merged into the run as `f375021` |
| `/check-code 20261227 plans/fixes/atlas-card-moves-into-view` | PASS | 2026-12-27 | one check of the whole run by Claude (Opus 5.6), at `0190457`, report: `plans/code_reviews/20261227-bugs-1_bug_check/report.md`; listed: F1 (`plans/fixes/findings/20261227-bugs-1`), F2 (`plans/fixes/findings/20261227-bugs-1-check`) |
| `/check-ui plans/fixes/atlas-card-moves-into-view 20261227` | PASS | 2026-12-27 | one check of the whole run by Claude (Opus 5.6), at `0190457`, report: `plans/code_reviews/20261227-bugs-1_bug_check/report.md` |
