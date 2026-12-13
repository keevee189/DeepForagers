# Fix Spec: Landscape layout on phones (`landscape-phones`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-13 | Vijay: "fix spec approved." (4:28 PM ET). Ideation with Vijay: "we can bravely get rid of the story panel here and only leave the kame button. also may be we can make the top info panel into a smaller panel on the side"; mockup v1 + chapter toast: "Yes please. so much more screen for the episode :)"; toast: "only the chapter title. Lets just keep that to 1 line."; side panel A on left: "Ok. by the way i like the condensed representation in the new mock up of the vitals."; bottom-left: "exactly. kame and vitals balance out each other :). feels more symmetrical." |
| 2a — Build & Polish | Approved | 2026-12-13 | Vijay: "2a approved :)" |
| 2b — Checkpoint & Review | PASS | 2026-12-13 | Commit (`fix(landscape-phones): implemented`): `50689ed` → `2be4a7c`; `/check-code` PASS, `/check-ui` PASS |
| Archived | Archived | 2026-12-13 | Vijay: "Ok. lets do it." |

- **Track:** `Both`
- **Governing standards (if Track B):** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md), [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md)
- **Mockup:** [mockup-landscape-v4.png](./mockup-landscape-v4.png) (v4: chapter-name toast, condensed vitals bottom-left; earlier options in side-panel-options.png, side-panel-top-vs-bottom.png) (scene pasted from Vijay's Pixel screencast; the seam under the whale is a mockup artefact)
- **Clarifications settled (2026-12-13 `/grill-me`):**
  1. **Hold-to-talk in landscape:** `#voice-qa-panel` floats as a compact glass card above/beside the Kame button while holding to talk, then fades out.
  2. **Chapter Toast trigger & text:** Fires once per chapter/phase transition using `EPISODE_CATALOG` chapter title for episodes, or `Surface` / `Descent` / `Hunt` / `Sleep` / `Ascent` for hero divers.
  3. **Profile switcher chip (`Typical ▾`):** Tapping the chip opens a compact 3-option dropdown (`Typical`, `Deep`, `Sleep 💤`) that closes on pick, outside tap, or `Esc`.
  4. **Right-side Tier 4 canvas cards (2a live polish):** In landscape phone, vertically center all right-side Tier 4 episode/diver cards in the safe band between the top bar (`52 px`) and the Kame button (`h - 82 px`) via `landscapePhoneRightCardY(h, cardH)` so none sit in the lower-right behind Kame.
  5. **Hidden `ArrowLeft` / `ArrowRight` QA shortcut (2a live polish):** When an episode or hero diver is active (and no modal/drawer/fact popup/input is open, with no modifier keys), `ArrowLeft` / `ArrowRight` cycles to the previous/next episode or diver (`replaceState` URL sync) for rapid QA; intentionally undocumented in the Shortcuts modal.

## 1. Problem & Root Cause
On a landscape phone (Vijay's Pixel, about 915×412 CSS px) the episode looks "really silly": the scene gets roughly 40% of the height.

- **Chrome eats half the screen.** `header.top-bar` + `.mobile-telemetry-bar` (`styles.css` ~1319, `top: 62px`) take ~25% of the height; `.story-dock` (fixed 96px card, `styles.css` ~7802 block) + progress rail take another ~25%.
- **CSS and canvas disagree on what a phone is.** CSS uses `(max-width: 768px), (max-height: 600px)` (`styles.css` 5880, 7802), so landscape gets the phone dock and hidden `.hud-left`. The canvas only checks width: `isCompactCanvas()` (`W ≤ 640`, `ts/render/hudLayout.ts:74`), `hudFallbackBottomInset()` (`> 768`, :84) and `placeSpotlightBadge` `leftSafe = 276` for `W ≥ 768` (:342). At 915px wide the canvas lays out for desktop: a 276px left gutter for a hidden panel, desktop pill and card sizes on a 412px-tall screen.
- **Top controls are desktop size.** Brand pill with text, full Typical/Deep/Sleep switch, Replay with label.
- **Edges wasted.** `<meta name="viewport">` (`index.html:5`) has no `viewport-fit=cover`; `env(safe-area-inset-*)` is used once in `styles.css` (569), so the notch side shows a black strip.
- Cinema Mode (hides HUD) exists but is reachable only via Settings or `H`.

## 2. Proposed Fix & Files Touched

### 2.1 One "landscape phone" rule
- Define landscape phone as `(orientation: landscape) and (max-height: 500px)` (covers phones; tablets in landscape are taller than 500).
- CSS: a single `@media` block for it, placed after the existing phone blocks so it wins.
- Canvas: add `isLandscapePhone(w, h)` next to `isCompactCanvas()` in `ts/render/hudLayout.ts`; `isCompactCanvas` becomes `w ≤ 640 || isLandscapePhone(w, h)` (callers pass height). `placeSpotlightBadge` uses `leftSafe` = side panel right edge + 14 in landscape phone (not 276), and `hudFallbackBottomInset` returns the slim bottom inset (~24px) there. Live `hud.obstacles` must include the side panel, top row and Kame button rects.

### 2.2 No story panel, Kame only
- In landscape phone, hide `.story-dock` content (card, title, phase label, `.phase-stepper`) but keep the Kame button (`.story-archive-btn`, currently inside `.story-dock`, `index.html:523`) visible, fixed bottom-right, 56–58px, `right/bottom = max(16px, safe-area)`. Beats still fly into it, count badge and arrival glow unchanged; tap opens the Story Log drawer as today. Hold-to-talk on Kame unchanged.
- Keep `aria-live` story updates reachable to screen readers (visually hide, don't `display:none` the live region).

### 2.3 Chapter toast
- When a chapter (phase) starts, show a glass toast at top centre with **only the chapter name** (the phase label, e.g. "Back at the Surface", without the depth part since the side panel shows depth), **one line**, ellipsis if too long, for ~4 s, then fade (respect `prefers-reduced-motion`: no slide, just appear/disappear). Tap opens the Story Log. Only in landscape phone.
- Reuses the existing phase label text; no new copy. Story beat lines (e.g. "Ahhhhhhhh! Fresh Antarctic Air!") are not shown in landscape; they live in the Story Log.

### 2.4 Top row and side info panel
- One top row (~34px controls, top 10px): **left** logo icon only, profile switch as one chip ("Typical ▾" opening the 3 options), Replay icon only; **right** pause, X-ray, field guide (count badge), settings as icons.
- `.mobile-telemetry-bar` becomes a compact vitals panel in the **bottom-left** corner, mirroring the Kame button bottom-right: **same width as the top-left logo + profile chip + Replay group (~148px)**, four condensed rows with label left (small caps, muted) and value right (Depth / O₂ / HR / Zone), ~115px tall. Bottom aligned with Kame's bottom edge, above the progress rail and any browser bottom bar; left offset `max(14px, safe-area-inset-left)`. Same values and IDs (restyle, no new element); not interactive. Why bottom-left (Vijay, Dec 13): Kame and vitals balance each other; when watching, hands cup the phone so the bottom corners stay visible; the panel isn't clickable. Not on the right: heroes swim right, so the right holds the action and callouts. Top-left (option A) and centred were considered and dropped.

### 2.5 Use the whole screen
- `index.html:5` viewport gets `viewport-fit=cover`; landscape-phone block pads fixed UI with `env(safe-area-inset-left/right/bottom)` so the scene runs under the notch but controls don't.
- Episode progress rail (`#episode-progress-rail`) stays as the thin bottom line with chapter ticks, edge to edge.
- Out of scope (future): fullscreen button (Android only), auto-hide chrome, PWA orientation.

### Files touched
`styles.css`, `index.html` (viewport meta; maybe a toast element), `ts/render/hudLayout.ts`, `ts/ui/controllers.ts` (toast on phase change, Kame positioning/obstacle rects), call sites of `isCompactCanvas` / `hudFallbackBottomInset` in `ts/renderer.ts` and `ts/render/episodes/*`, tests (`tests/` hudLayout unit tests + a layout guard).

### Interactions
- `20261213_bug_bag` Bug 3 restacks `.story-meta-row`/`.phase-stepper`; harmless here (hidden in landscape) but build on top of it.
- story-panel-gemini phone rules (D3 landscape) are superseded for landscape phones only; portrait phones unchanged.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** Rotating does not change profile, cinema mode, X-ray or chapter state.
- [x] **Idempotency & Re-Entry:** Rotating mid-chapter does not replay the toast or restart narration; toast shows once per chapter start.
- [x] **History & Focus Hygiene:** If focus is inside the hidden story card when rotating to landscape, move it to the Kame button. Toast is not focusable except as a button; no history entries.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** canvas pills/badges clear the side panel, top row and Kame via `exclusions`; X-ray and spotlight readable at 412px height.
- [x] **Factual claims & telemetry:** N/A — no new copy or numbers.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (457/457) | 2026-12-13 | Added landscape-phone `hudLayout`, Tier 4, `placePopupCallouts`, `layoutXrayOrganPills` unit tests |
| Live browser check (`1280×800`, `390×844`, **`915×412` and `844×390` landscape**; rotate mid-episode; `Esc`/Back) | PASS | 2026-12-13 | Verified `whale`, `cuttlefish_hypnosis`, `humboldt_squid_double_life`, `sailfish_invisible_sword`, `dolphin_mud_ring`, `octopus_long_watch`, `orca_wave_wash`, `iguana_cold_dive`; 0 console/network errors |
| Local checkpoint commit (`fix(landscape-phones): implemented`) | `50689ed` → `2be4a7c` | 2026-12-13 | Clean git tree for `landscape-phones` before review |
| `/check-code 20261213 plans/fixes/landscape-phones` | PASS | 2026-12-13 | Reviewed `50689ed`, fixes verified at `2be4a7c`; deferred: none |
| `/check-ui plans/fixes/landscape-phones 20261213 http://localhost:8123` | PASS | 2026-12-13 | Reviewed `50689ed`, fixes verified at `2be4a7c` (`1280×800`, `390×844`, `915×412`, `844×390`; 0 console/network errors; 60 Hz rAF unmeasured in sandboxed runner); deferred: none |
