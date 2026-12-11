# Fix Spec: More Prominent Atlas Pin & Cluster Focus Highlight (`atlas-focus-highlight`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-08 | "fix spec approved" + Option A keyboard dwell ("final sign off on design for this project") |
| Implemented | Done | 2026-12-08 | `4c0c4c0`, Must-Fix at `88197c0`, Option A dwell at `71de1f9`, `1000 ms` dwell at `9fae74b` |
| Archived | Done | 2026-12-08 | "yes plesae. lets archive and push all the changes to origin" |

- **Track:** `Track A — UI / Routing / State`

## 1. Problem & Root Cause
- **Current behavior (`styles.css:5534-5673`):** Resting Atlas pins already use a `2px` cyan/gold border (`0.78`–`0.84` alpha), a `16px` glow, and bob/pulse animations, while resting cluster orbs already render an expanding `::before` halo (`atlas-halo`). When a marker receives `.is-focused` (via arrow-key navigation, hover, or `Esc` restore), `.atlas-pin.is-focused .atlas-pin-disc` only scales to `1.16` with a white border and two low-alpha box-shadow rings (`0.34` and `0.14`), and `.atlas-pin-label` / `.atlas-cluster-label` do not change at all. Against the bright ocean map and neighboring markers, the highlighted pin is hard to spot at a glance.
- **Desired behavior:** Make `.is-focused` unmistakably distinct from resting markers on both `.atlas-pin` (cyan diver & gold episode variants) and `.atlas-cluster` using higher-contrast double rings, a slightly larger focus scale, a pulsing outer beacon ring, and an emphasized label pill—while respecting `prefers-reduced-motion: reduce`. In addition, when navigating with keyboard arrow keys (`ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown`), hide any open `#atlas-preview-card` immediately so the map stays unobstructed while hopping, and open the card after a `1000 ms` (`1 s`) dwell once navigation pauses on a marker.

## 2. Proposed Fix & Files Touched
1. **`styles.css` (Atlas marker focus styles, lines ~5534–5713 & ~5960–5969):**
   - Add `position: relative;` on `.atlas-pin-disc` (matching `.atlas-cluster-orb`) so `::after` can anchor cleanly around the disc.
   - Increase `.is-focused` scale slightly: `scale(1.22)` on `.atlas-pin.is-focused .atlas-pin-disc` and `scale(1.14)` on `.atlas-cluster.is-focused .atlas-cluster-orb`.
   - Strengthen `.is-focused` ring contrast: `3px solid #ffffff` border (`#fff6d6` for `.is-episode`), dark `2px` separation ring (`rgba(3, 12, 28, 0.92)`), crisp `5px` outer accent ring (`#38e8ff` at `0.95` alpha, or `#f5b942` for `.is-episode`), and stronger `0 0 28px` outer glow.
   - Add an expanding/pulsing outer beacon ring via `.atlas-pin.is-focused .atlas-pin-disc::after` and `.atlas-cluster.is-focused .atlas-cluster-orb::after` (`inset: -8px`, reusing `@keyframes atlas-halo` or a dedicated focus-halo keyframe), and include both `::after` rules in the `@media (prefers-reduced-motion: reduce)` block (`animation: none !important`).
   - Emphasize `.atlas-pin.is-focused .atlas-pin-label` and `.atlas-cluster.is-focused .atlas-cluster-label` with a `#38e8ff` border (`#f5b942` for `.is-episode`), brighter tinted background, crisp `#ffffff` text, and subtle accent glow.
2. **`ts/ui/controllers.ts` (`ExpeditionAtlasController`, arrow-key preview dwell):**
   - On `ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown` in `handleAtlasKey`, immediately call `hidePreview()` (clearing any pending dwell timer), update `.is-focused` and DOM focus without synchronously opening `#atlas-preview-card` (`suppressNextFocusPreview` guard around `btn.focus()`), and schedule a `1000 ms` dwell timer (`KEYBOARD_PREVIEW_DWELL_MS = 1000`) to open `#atlas-preview-card` for the resting `focusedTargetId`.
   - Cancel the dwell timer in `hidePreview()`, `_showPinPreview()`, `_showClusterPreview()`, and `handleAtlasKey('Enter')` so `Enter`, `Escape`, mouse hover/tap, cluster zoom, or view switches never trigger a stale delayed card.
3. **`tests/ui/smoke.ui.ts`:**
   - Verify in `[interaction] Atlas arrow navigation, cluster Enter/Esc focus restore, and list-view guard` that `ArrowRight` initially keeps `#atlas-preview-card` hidden while moving `.is-focused`, then opens `#atlas-preview-card` after the `1000 ms` dwell.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** No route, URL parameter, or optional JS flag is added or altered.
- [x] **Idempotency & Re-Entry:** CSS `.is-focused` styles plus the `1000 ms` arrow-key dwell timer preserve existing hover, `Tab`, `Enter`, and `Escape` state transitions and cancel cleanly on view/cluster changes.
- [x] **History & Focus Hygiene:** No history entries added; focus outline remains suppressed on `.atlas-pin`/`.atlas-cluster` in favor of the high-contrast `.is-focused` ring/halo, and `prefers-reduced-motion: reduce` disables animations.

### Track B — Visual, Simulation & Standards Retrofit
- `N/A — Track A CSS-only Atlas DOM marker highlight enhancement; no canvas rendering, X-Ray, or audio code is modified.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-08 | 383/383 tests pass (58 suites, 0 failed) at `9fae74b` |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-08 | `npm run test:ui`: 42/42 checks pass (`UI_SMOKE_SUMMARY` score 0, 0 failed) at `9fae74b` |
| Local checkpoint commit (`fix(atlas-focus-highlight): implemented`) | PASS | 2026-12-08 | `4c0c4c0` / `88197c0` / `71de1f9` (clean git tree before review) |
| `/check-code 20261208 plans/fixes/atlas-focus-highlight` | PASS | 2026-12-08 | Reviewed `71de1f9` (Option A 450 ms dwell); Must-Fix: 0; deferred: `dismissPreview()` timer cancel during 450 ms World-view dwell |
| `/check-ui plans/fixes/atlas-focus-highlight 20261208 http://localhost:8123` | PASS | 2026-12-08 | Reviewed `71de1f9` (`1280×800` & `390×844`, 0 console/network errors); Must-Fix: 0; deferred: pre-existing zoomed mobile `Bluefin Tuna` top-edge clip (~4–5 px) & tap-opened mobile `Escape` focus edge case |
