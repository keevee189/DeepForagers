# Fix Spec: Cape Gannet landscape telemetry & Settings overlap (`gannet-landscape-telemetry-overlap`)

> **How to use:** *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(gannet-landscape-telemetry-overlap): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/gannet-landscape-telemetry-overlap/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-22 | *"spec approved"* — ready for Phase 2a |
| 2a — Build & Polish | Approved | 2026-12-22 | *"fix-bugs 3"* (built by Claude); *"Ready for review"* |
| 2b — Checkpoint & Review | PASS | 2026-12-22 | Commit (`fix(gannet-landscape-telemetry-overlap): implemented`): `ef2120e` |
| Archived | Done | 2026-12-22 | *"lets raise them as issues (micro or fix) and resolve this"* |

- **Track:** `Both` — Track A (Settings popover / `#voice-qa-panel` stacking & layout on landscape phones) and Track B (Cape Gannet Tier 4 Ballistic Telemetry card rect & label spacing).
- **Governing standards:** [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md), [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md)
- **Source:** Observed during `/check-feature plans/features/shipped/story-panel-toggle` (2026-12-21, pre-existing outside `story-panel-toggle` footprint).
- **Player impact:** blocked · on opening · stays · some players

![Voice panel covers the lower half of the Ballistic Telemetry card; two X-Ray labels overlap above it](shots/gannet-landscape-telemetry-overlap-landscape.webp)
*`844×390` · `/?episode=gannet_plunge_dive&test=true&mockVoice=1`, hold `K` · while Kame is listening · `cf87242` · 2026-12-22*

**Also seen while taking the picture (2026-12-22):** the `Chest Airbags` and `Sealed Nostrils` X-Ray labels overlap each other above the telemetry card. The Settings `X` close button was clear in Chromium, so problem 2 below may only show in a webview.

## 1. Problem & Root Cause
On **Cape Gannet** (`episode=gannet_plunge_dive`) at **`844×390` (landscape phone)**:
1. **Voice panel overlap:** `#voice-qa-panel` (`styles/08-voice-landscape.css:1220-1233`, `bottom: calc(max(16px, env(safe-area-inset-bottom)) + 68px)`, measured `y=225.13..306.18`) overlaps the bottom row (`Airbags: Compressed`) of the Tier 4 Ballistic Telemetry canvas card (`ts/render/episodes/cetaceanPack/gannetPlungeDive.ts:1001`, rect from `gannetTelemetryCardRect()` in `ts/render/episodesShared.ts:479-491`, `w = 112`, `h = 180`, `x = 722`).
2. **Settings modal collision:** When `#settings-popover` (`styles/02-top-bar-popovers.css:670-688`, `top: 64px`, `right: 16px`, `z-index: 46`) is open on `844×390`, the Ballistic Telemetry card and bottom-right Kame button visually collide with the right edge of the popover (covering the `X` close button and right-side switches in webview compositing).
3. **Compact label crowding:** Inside the `112 px` compact Ballistic Telemetry card (both `390×844` and `844×390`), `Alt / Depth` sits tight against negative values like `-2.3 m`.

## 2. Proposed Fix & Files Touched
- **Landscape clearance vs `#voice-qa-panel`:** Decide and implement either lifting/compacting `gannetTelemetryCardRect(844, 390)` above the voice panel band, shifting `#voice-qa-panel` left of the card on landscape phones, or hiding the canvas card while voice is active on landscape phones.
- **Settings popover unobstructed on `844×390`:** Ensure `#settings-popover` renders cleanly above Kame and canvas chrome (check top-layer/popover stacking and `right` / `max-height` on `844×390`), leaving its `X` close button and every toggle unobstructed.
- **Compact card label spacing:** Adjust label text/font spacing in `gannetPlungeDive.ts` so `Alt / Depth` never crowds `-2.3 m` at `112 px` width.
- **Files likely touched:**
  - `ts/render/episodesShared.ts` (`gannetTelemetryCardRect`)
  - `ts/render/episodes/cetaceanPack/gannetPlungeDive.ts` (Ballistic Telemetry drawing / compact spacing)
  - `styles/02-top-bar-popovers.css` / `styles/08-voice-landscape.css` (`#settings-popover` & `#voice-qa-panel` landscape layout)
  - `tests/sim-hud-xray.test.ts` or episode HUD rect test (assert `gannetTelemetryCardRect(844, 390)` clears the landscape `#voice-qa-panel` rect)

### Decision Log
- **2026-12-22 — Voice panel:** move `#voice-qa-panel` left of the right-side Tier 4 cards on landscape phones, in every story. Rejected: hiding the card (loses the numbers while asking about them), lifting it (180 px does not fit above the panel). User picked *"Move panel left"*.
- **2026-12-22 — Scope added:** the overlapping `Chest Airbags` / `Sealed Nostrils` X-Ray labels are fixed in this build. Only one label row fits above the card, so one label moves left. User picked *"Add to this build"*.

- **2026-12-22 — Label fix lives in the shared `layoutXrayOrganPills()`** (`ts/render/hudLayout.ts`), so every X-Ray story gets it. It acts only when two label boxes still overlap; other layouts are unchanged. `canvas-callouts-spec.md` rule 3 says so.
- **2026-12-22 — Compact card label:** `Altitude` above the water, `Depth` below, instead of `Alt / Depth`, which ran 6 px into the value. Desktop keeps `Alt / Depth`. Values unchanged.
- **2026-12-22 — Settings (problem 2):** no change. In Chromium at `844×390` the popover is in the top layer and its `X` is clear. The webview report was not reproduced.

- **2026-12-22 — Labels follow the panel's size:** `HudLayoutObserver` now watches `#voice-qa-panel` for size changes. Before, labels kept clear of its opening size only, and the moved panel covered part of a label in Electric Ray once Kame answered.

## 3. Track Checklists
Complete the active track(s) before coding; mark an unused track `N/A — <reason>`.

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** Omitted optional flags (`null`/`undefined`) preserve existing user state (`localStorage`, active toggles) rather than resetting to `false`. *N/A — no flags or settings changed.*
- [x] **Idempotency & Re-Entry:** Firing a route, action, or `popstate` for the *already active* experience preserves in-flight state (chapter, elapsed progress). *N/A — no routes or actions changed.*
- [x] **History & Focus Hygiene:** Opening/closing `#settings-popover` on `844×390` preserves keyboard focus and `Esc` unwinding without touching history.
- [x] **Panel-Swap Consistency:** On `844×390`, `#voice-qa-panel` and `#settings-popover` never clip or collide with Kame or the Ballistic Telemetry card.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** Live-HUD pill clearance via `exclusions` (`canvas-callouts-spec.md`) remains clean across `1280×800`, `390×844`, and `844×390` after adjusting `gannetTelemetryCardRect()`.
- [x] **Factual claims & telemetry:** Existing telemetry values/units unchanged; only spacing/label placement adjusted.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | 642 of 642 | 2026-12-22 | plus `test:ui` files, run in shards: 60 of 60 |
| Live browser check (`1280×800`, `390×844`, `844×390` Cape Gannet + Settings + Voice) | Builder: clear at all three, and `667×375` | 2026-12-22 | On `:8124`. Label hops over 25 px in 20 s of chapter 1 at `844×390`: 16 (4 before, when labels overlapped in about half the frames) |
| Local checkpoint commit (`fix(gannet-landscape-telemetry-overlap): implemented`) | done | 2026-12-22 | `ef2120e`, clean tree |
| `/check-code 20261222` | PASS | 2026-12-22 | Reviewed ef2120e; Must-Fix: 0; Should-Fix → S1 `xray-labels-tight-landscape`, S2 `voice-panel-narrow-phone-readouts`. Reviewed by Claude, who also built it |
| `/check-ui plans/fixes/gannet-landscape-telemetry-overlap 20261222 http://localhost:8124` | PASS | 2026-12-22 | Reviewed e2fc618 (built from e2fc618), Claude's server; Must-Fix: 0; Should-Fix → S1 `xray-labels-tight-landscape`, S2 `xray-labels-across-voice-panel`, S3 `gannet-airbags-badge-fit`; simulated input; blocked: T13 (real mic & phone long-press manual check). Pictures: `.reports/shots/20261222-gannet-landscape-telemetry-overlap-check-ui/` |
