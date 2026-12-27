# Feature Spec: Landing View Shortcuts — Atlas (A), Depth (D), Index (I) (`atlas-view-shortcuts`)

> **Status:** Implemented (archived 2026-12-26).
>
> **How to use:** *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(atlas-view-shortcuts): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until it is archived on *"Verified, archive it"* (move to `plans/features/shipped/atlas-view-shortcuts/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-26 | *"spec approved."* — committed as `spec(atlas-view-shortcuts): approved` |
| 2a — Build & Polish | Approved | 2026-12-26 | *"2a approved"*. Start: asked *"Start building atlas-view-shortcuts as soon as the comparison is finished?"*, he answered: *"Yes, start it then"* (the start only) |
| 2b — Checkpoint & Review | PASS | 2026-12-26 | Commit `63b1ebe`, final code `e4863bf`; built by Opus 5.6. Agreed in the consultation: S1 *"Make it wider"* |
| Archived | Done | 2026-12-26 | *"Verified, archive it"*; merged into `20261226-feature`, waits for `/check-daily` |

- **Track:** `Track A — UI / Routing / State`
- **Source:** User request (`/ideate` 2026-12-26)

### Decision Log
| Date | Gate | Decision | Rejected Alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-26 | Sparring | Pressing `A`/`D`/`I` for the already-active view is a strict no-op (keeps open preview card, zoom state, and popups in place). | Matching button click's `hidePreview()` on Atlas re-click. | Prevents accidental dismissal of an open card on redundant keypress. |
| 2026-12-26 | Sparring | On a real view transition (`target !== current`), dismiss lightweight landing popups (species/episode preview card, Landing Explorer menu, `?` Shortcuts popover) and switch views with the existing 280 ms directional slide (respecting reduced motion). Full-screen/blocking modals (Quick Tour, Episode Highlights/Reel, Ocean Passport, Quiz, Field Guide, Settings) remain protected and continue to require `Esc`. | Letting `A`/`D`/`I` interrupt Quiz or Quick Tour. | Avoids kicking the user out mid-quiz or mid-tour while letting pin preview cards dismiss cleanly when jumping to Depth/Index/Atlas. |
| 2026-12-26 | Sparring | Track as `plans/features/atlas-view-shortcuts/` (Track A feature). | Micro fix card. | Extends landing-page keyboard navigation functionality. |
| 2026-12-26 | 2a | `_switchView` itself is now the public `switchView`, which the buttons and the keys both call. | A public wrapper around a private method. | One name for one path; same behavior. |
| 2026-12-26 | 2b | On sideways phones the landing page's `?` list is wider (400 px instead of 296), so that all its lines fit. The list in a dive keeps its width. | Leaving it as it is (it scrolls); dropping the row. | Vijay: *"Make it wider"* (`/check-ui` S1). |
| 2026-12-26 | 2a | The key handler asks the Passport itself whether it is open. | Relying on `passportWiring.handleGlobalKey`, as §2 first said. | That handler stops all keys only for a Quiz; an open Passport lets letters through, so the view would have changed behind it. |

## 1. Problem & Root Cause
The landing page toolbar offers three view modes (`Atlas`, `Depth`, `Index` via `#btn-view-atlas`, `#btn-view-depth`, `#btn-view-list` in `index.html:815-826`), and already supports single-key shortcuts for other landing actions (`V` Highlights, `P` Passport, `Q` Quick Tour, `/` Search, `?` Shortcuts) in `ts/app/keyboard.ts:135-185`. There are currently no keyboard shortcuts to switch between the three main views.

## 2. Proposed Fix & Files Touched
- **`ts/app/keyboard.ts` (`handleGlobalKeyDown`):**
  - In the landing-page (`!host.dom.welcomeOverlay.classList.contains('hidden')`) branch, handle case-insensitive `a` (`'atlas'`), `d` (`'depth'`), and `i` (`'list'`) when `!e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat`, not inside an `INPUT`/`TEXTAREA`/`SELECT` (`!inInput`), and no blocking modal is open (`Quick Tour`, `screensaverActive`, `Quiz` via `passportWiring.handleGlobalKey`, `Passport` via `passportWiring.passportModal.isOpen()`, `Field Guide`, `Gemini`, `Settings`).
  - Check `if (host.atlas.getViewMode() === targetView) return;` **first** — strict no-op (do not dismiss any open preview card, Landing Explorer menu, or `?` Shortcuts popover).
  - Otherwise (`targetView !== currentView`):
    - Call `e.preventDefault()`.
    - Dismiss lightweight popups: close `?` Shortcuts popover (`host.setShortcutsOpen(false)` if open), close Landing Explorer menu (`host.passportWiring.setLandingMenuOpen(false)` if open), and let the view switch dismiss `#atlas-preview-card`.
    - Switch via the existing animated switch path (`host.atlas.switchView(targetView)`).
    - Move focus out of any newly hidden panel or popup (e.g., if `document.activeElement` was inside a hidden panel/popup, blur it or move focus to the newly active `#btn-view-*` toggle button).
  - Note: active search query stays preserved across views, matching button clicks.
- **`ts/ui/controllers/expeditionAtlas.ts` (`ExpeditionAtlasController`):**
  - Make the private `_switchView(mode)` public as `switchView(mode: AtlasViewMode): void`, so keyboard and button clicks share one animated path (preserving the 280 ms directional slide and `isReducedMotion()` guard).
- **`ts/ui/passportWiring.ts` (`PassportWiringHandle`):**
  - Expose `setLandingMenuOpen: (open: boolean, restoreFocus?: boolean) => void` on `PassportWiringHandle` so `keyboard.ts` can close `#landing-explorer-popover` on a real view transition.
- **`index.html`:**
  - Add `title` tooltips on `#btn-view-atlas` (`Atlas view (A)`), `#btn-view-depth` (`Depth view (D)`), and `#btn-view-list` (`Index view (I)`), matching `#btn-screensaver`'s `title="Start Episode Highlights (V)"`.
  - Add a row in `#shortcuts-grid-atlas`:
    `<div class="shortcut-row"><kbd>A</kbd><kbd>D</kbd><kbd>I</kbd><span>Switch to Atlas, Depth, or Index view</span></div>`
- **`README.md`:**
  - Add `A` / `D` / `I` to §5 Keyboard Shortcuts table.
- **`tests/`:**
  - Add unit tests covering `handleGlobalKeyDown` on the landing page for `A`/`D`/`I`:
    - Switching between all three views (`atlas` ↔ `depth` ↔ `list`).
    - Strict no-op when already on the active view (preview card, Landing Explorer menu, and `?` Shortcuts popover remain open).
    - Dismissing preview card, Landing Explorer menu, and `?` Shortcuts popover on a real view switch.
    - Ignoring keys inside `#atlas-search-input`, with `Ctrl`/`Meta`/`Alt` modifiers, on `e.repeat`, and while blocking modals (Quick Tour, Ocean Reel, Passport, Quiz, Field Guide, Settings) are open.
    - Confirming `A`/`D`/`I` do nothing during a live expedition.

## What this change can break
*(`/check-ui` looks only here. Drafted with the spec, brought up to date at the end of the build.)*
- **Stories:** none (landing-page-only keyboard shortcuts; live dive/episode keyboard branch untouched).
- **Elsewhere:** Landing page views (Atlas map, Depth column, Index list), `#atlas-preview-card`, `#landing-explorer-popover`, `#shortcuts-popover` (`?`), `#atlas-search-input`, and landing-page modals (Quick Tour, Ocean Reel, Passport, Quiz, Field Guide, Settings); the tooltips of the three view buttons and the new row in the landing page's `?` list, which is wider on sideways phones.
- **Sound and smoothness:** no — no audio, narration, timing, episode content, or continuous canvas drawing changes.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** N/A for URL flags — these shortcuts trigger view transitions directly on the landing page without adding or resetting optional route flags or `localStorage` preferences.
- [x] **Idempotency & Re-Entry:** Pressing `A` on Atlas, `D` on Depth, or `I` on Index returns immediately as a strict no-op, preserving open preview cards, zoom state, and any open popups.
- [x] **History & Focus Hygiene:** No browser history entries are pushed. On a real view switch, lightweight popups close and focus is moved out of newly hidden panels/popups so focus never gets trapped in a hidden element.
- [x] **Panel-Swap Consistency:** Reuses the existing `switchView(mode)` path (before: `_switchView`) so the 280 ms directional slide, reduced-motion behavior, and toolbar active-pill thumb stay identical to clicking `#btn-view-atlas` / `#btn-view-depth` / `#btn-view-list`.

### Track B — Visual, Simulation & Standards Retrofit
N/A — landing keyboard/UI state only; no visual rendering, simulation, narration, or audio changes.

### Track C — Process / Tooling
N/A — app feature, not process/tooling.

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| S1 (`/check-code`): with the mouse on a map pin, `D` opened Depth but its starting animal's card vanished after 180 ms | new | `c60b19a` | New step in the browser test (`tests/ui/viewShortcutsContract.ts`): fails without the fix, passes with it |
| S1 (`/check-ui`): on a sideways phone the new row pushed the last line of the landing page's `?` list out of view | new | `e4863bf` | New step in the same browser test (24 px hidden without the fix, 0 with it); pictures at 844×390, 740×360, 667×375 and of the list in a dive |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-26 | Full run at `e4863bf`: 836 of 836 |
| `npm run test:ui:built` (whole browser suite) | PASS | 2026-12-26 | At `e4863bf`: 64 of 64, one more than before this change |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-26 | Claude's server `:8124`, both sizes, no errors; Vijay tried it there too: *"looks good. a good accessibility feature"* |
| Local checkpoint commit (`feat(atlas-view-shortcuts): implemented`) | Done | 2026-12-26 | `63b1ebe`, clean tree |
| `/check-code 20261226-feature` | PASS | 2026-12-26 | Reviewed `63b1ebe`, fixes verified at `c60b19a`, and the fix for `/check-ui` S1 at `e4863bf`; standards read: 1 of 7, not x-ray, canvas-callouts, episode-pacing, high-speed-replay, dimensional-rendering, episode-soundscape; Must-Fix: 0; fixed: S1; listed: N1 (F1 in `plans/fixes/findings/20261226-atlas-view-shortcuts/`, was there before) |
| `/check-ui plans/features/atlas-view-shortcuts 20261226-feature http://localhost:44851` | PASS | 2026-12-26 | Reviewed `36de117` (built from it), fixes verified at `e4863bf`; Must-Fix: 0; fixed: S1; listed: none; own server on a random port; results: `.reports/shots/20261226-atlas-view-shortcuts-check-ui/` |
