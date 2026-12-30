# Fix Spec: Replace "Press X" with "Tap X-Ray" on touch-only screens (`press-x-on-phones`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-29 | Vijay (`--qualify`): *"yes.. the fix was to replace Press X by the <replacement text>. Ok. here you are saying it is 'Tap X-Ray'. that is fine. Lets write the fix for it."* |
| 2a — Build & Polish | Complete | 2026-12-29 | Local tests passed (`378/378` local, `3/3` exhaustive). Proceeding straight to `/verify-build`. |
| 2b — Checkpoint & Review | Complete (PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md)) | 2026-12-29 | Commit (`fix(press-x-on-phones): implemented`): `73adc6fc` (built by Gemini Helium (Medium)). `Branch: daily_feature` — `/check-code` and `/check-ui` wait for `/check-daily`. |
| Archived | Implemented | 2026-12-29 | Archived to `plans/fixes/shipped/press-x-on-phones/`. Merged into `20261229-feature` (`PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md)`). |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `20261229-prepare` `C.261229010741`
- **Bug ID:** `C.261229010741`
- **Player impact:** `blocked · using a feature · stays · some players`
- **Size:** `M · 4 files across 20 stories plus shared helper`
- **Branch:** `daily_feature`
- **Prepared:** 2026-12-29, antigravity, at `3a95109a`
- **Proof:** `unit`, fails at `3a95109a`: `touch-only phone painted keyboard hint(s): Eye Heater • Press X` (`proof.txt` beside this card)

![Eye Heater, Press X, on a phone](shots/press-x-on-phones-phone.webp)
*390×844 · `/?episode=swordfish_bullet_time&chapter=2&xray=0` · X-Ray off · 4 s · `3a95109a` · 2026-12-29*

## 1. Problem & Root Cause
On touch-only phones and tablets (`window.matchMedia('(hover: none)').matches`), spotlight badges and copy tell the player to **"Press X"** / **"press X"** even though those devices have no X key.

Hard-coded `"Press X"` / `"press X"` strings appear in four places:
- `ts/sim/episodeSpotlights.ts` — 63 `xrayOffBadgeText` entries (e.g. `'Eye Heater • Press X'`)
- `ts/sim/wildlife.ts:263` — `'Clear Blood • Press X'`
- `ts/ui/episodeChapterStory.ts` — 8 chapter story lines (5 uppercase `Press X`, 3 lowercase `press X`)
- `ts/episodeFeatureFacts.ts` — 4 feature fact-card interaction lines (1 uppercase `Press X`, 3 lowercase `press X`)

All spotlight badges (both `episodeSpotlights.ts` and `wildlife.ts`) are rendered through `ts/renderer.ts:1675-1697`, where `this.touchOnly` (`window.matchMedia('(hover: none)').matches`) already exists (`ts/renderer.ts:239`).

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-29, --qualify): On touch-only screens (`(hover: none)`), replace `"Press X"` with `"Tap X-Ray"` (and lowercase `"press X"` with `"tap X-Ray"`). On hover-capable/desktop screens, keep `"Press X"` / `"press X"` unchanged. The approval covers only this.

**Implementation:**
- Add one small shared pure helper (e.g. `adaptXrayHint(text: string, touchOnly: boolean): string`) that, when `touchOnly` is `true`, replaces `/\bPress X\b/g` with `'Tap X-Ray'` and `/\bpress X\b/g` with `'tap X-Ray'` (leaving `text` unchanged when `false`).
- Apply it where those strings are displayed on screen (keeping the source strings as `"Press X"` so desktop wording stays identical):
  - `ts/renderer.ts` — spotlight badge text (`sp.badgeText`) passed to `measureText()` and `_enqueueSceneLabel()`, using the existing `this.touchOnly` flag. (Covers all 63 `episodeSpotlights.ts` labels and `wildlife.ts`'s `'Clear Blood • Press X'` in one place.)
  - `ts/ui/episodeChapterStory.ts` — chapter story text when rendered on a `(hover: none)` screen.
  - `ts/episodeFeatureFacts.ts` (or the UI view that renders `interaction` / fact card text) — fact-card lines when rendered on a `(hover: none)` screen.
- Check that no spotlight badge gets truncated or overlaps neighbors with the 2-character longer `"Tap X-Ray"` label at `390×844` (the pill width is measured from the adapted text via `ctx.measureText()`).

**Files:**
- `ts/data.ts` (`isTouchOnlyScreen()`, `adaptXrayHint()`)
- `ts/renderer.ts` (spotlight badge text measurement + enqueue, reuses `isTouchOnlyScreen()`)
- `ts/ui/controllers/hud.ts` (`setStory()` adapts story dock and archived beat text)
- `ts/app.ts` (episode feature fact popup `interaction`, reuses `isTouchOnlyScreen()`)
- `ts/ui/sceneText.ts` (episode feature and episode meta `interaction` text)
- `tests/exhaustive/press-x-on-phones.test.ts` (moved from `proof.txt`, plus helper & fact-card assertions)

## What this change can break
- **Stories:** all 20 episodes that have `xrayOffBadgeText`, `wildlife.ts` icefish badge, and story/fact cards with `"Press X"`.
- **Elsewhere:** desktop (`hover: hover`) must still show `"Press X"` verbatim. Spotlight badge pill width grows slightly on touch-only phones (`"Tap X-Ray"` vs `"Press X"`).
- **Sound and smoothness:** no (string replace only when drawing a badge or opening a card).

## Must-run tests
- `npm run test:exhaustive -- tests/exhaustive/press-x-on-phones.test.ts` (from `proof.txt`) — fails on `3a95109a` with `Eye Heater • Press X`.
- `390×844` (touch) · `/?episode=swordfish_bullet_time&chapter=2&xray=0` · 4 s: spotlight badge reads `"Eye Heater • Tap X-Ray"`, not `"Press X"`.
- `1280×800` (mouse) · `/?episode=swordfish_bullet_time&chapter=2&xray=0` · 4 s: spotlight badge still reads `"Eye Heater • Press X"`.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** `touchOnly` is read via the existing `window.matchMedia('(hover: none)').matches` check; no `localStorage` or toggle state is altered.
- [x] **Idempotency & Re-Entry:** Pure string replacement is idempotent (`"Tap X-Ray"` contains no `"Press X"`).
- [x] **History & Focus Hygiene:** N/A — text display only.
- [x] **Panel-Swap Consistency:** N/A — no panel geometry or swap behavior changes.

### Track B — Visual, Simulation & Standards Retrofit
N/A — touch wording adaptation only; no simulation, X-Ray layers, narration, or 2.5D changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-29 | `73adc6fc`: 871/871 unit tests, 3/3 exhaustive (`tests/exhaustive/press-x-on-phones.test.ts`); 0 of 64 browser tests (whole suite runs in `/check-daily`). |
| Live browser check (`390×844` touch & `1280×800` desktop) | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | `Branch: daily_feature` — checked with all fixes of the day in `/check-daily`. |
| Local checkpoint commit (`fix(press-x-on-phones): implemented`) | PASS | 2026-12-29 | `73adc6fc` (built by Gemini Helium (Medium)). |
| `/check-code <base-branch> plans/fixes/press-x-on-phones` | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | `Branch: daily_feature` — checked with all fixes of the day in `/check-daily`. |
| `/check-ui plans/fixes/press-x-on-phones <base-branch> <url>` | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-29 | `Branch: daily_feature` — checked with all fixes of the day in `/check-daily`. |
