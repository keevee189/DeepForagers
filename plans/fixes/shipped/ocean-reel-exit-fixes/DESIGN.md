# Fix Spec: Ocean Reel Exit Fixes (`ocean-reel-exit-fixes`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | **Approved** | 2026-12-04 | Raised by the Claude `/audit-me` review of the shipped Ocean Reel (commit `1176205` vs `80c0704`). User proposed the touch "Exit?" modal for M3 → Claude suggested 5 adjustments → User: *"Ok. yes please."* (adjustments accepted, see Decision Log) → User: *"Fix spec approved"* |
| Implemented | Done | 2026-12-04 | Commit (`fix(ocean-reel-exit-fixes): implemented`): `3fb5e91`; review fixes `294fe11`, audit row `45a6798` |
| Archived | Done | 2026-12-04 | User, after checking full-screen `Exit reel` in desktop Chrome: *"Verified, archive the fix"* → moved to `plans/fixes/shipped/ocean-reel-exit-fixes/` |

- **Track:** `Both`. Track A because exit paths, `history`, `popstate`, focus and the full-screen hand-off change. Track B (light) because a new on-screen modal is drawn over the reel.
- **Governing standards (if Track B):** [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md) (exit hierarchy, keyboard parity, touch targets). No episode renderer, X-Ray, callout, pacing, replay, dimensional-rendering or soundscape code changes; the soundscape is only ducked while the modal is open (already allowed by the reel's crossfade rule).
- **Feature this fixes:** [`plans/features/shipped/screensaver-mode/DESIGN.md`](../../../features/shipped/screensaver-mode/DESIGN.md) (Decision Log D6, D8, D15, D18).
- **Branch:** `20261204-ocean-reel-exit-fixes`, cut from day branch `20261204` (or the current day branch when built).
- **Preview:** [`preview.html`](./preview.html) — the touch modal's look and behaviour (tap to pause, 3 choices, 10 s auto-resume, idle toggle, phone/tablet frames).

## Decision Log
| # | Date | Decision | Rejected alternatives | Why |
| :- | :--- | :--- | :--- | :--- |
| F1 | 2026-12-04 | On touch screens, a tap on the reel (outside a visible pill) **pauses the reel and opens a "Leave the Ocean Reel?" modal**. Reopens D6 for touch input only. | Bring back a touch-only ✕ (Claude's first recommendation); tap-anywhere-to-exit | User's idea. A stray tap never kills the reel, the pill stays clean (D18 holds), and the question is one a kid understands |
| F2 | 2026-12-04 | The modal has **3 verb buttons**, not Yes / No: **▶ Dive in: `<shortTitle>`** (primary, opens that clip's episode or dive), **Keep watching** (default focus), **Exit reel** (quieter) | `Exit? Yes \| No` (user's first sketch) | Without a third choice the `Open` action is unreachable by tap; opening is the point of the feature ("make kids want to play"); verb labels are clearer for kids than Yes/No |
| F3 | 2026-12-04 | **Auto-resume after 10 s** with no answer (= Keep watching), shown as a draining bar on the Keep-watching button | Modal stays until answered | A toddler's tap on a kiosk/classroom tablet must not freeze the reel forever |
| F4 | 2026-12-04 | **Touch input only** (`PointerEvent.pointerType === 'touch'` or `'pen'`). Mouse and keyboard keep today's behaviour: movement reveals the pill, `Esc` exits | Modal for every input | A modal on every mouse wiggle would be annoying on desktop |
| F5 | 2026-12-04 | Other exits unchanged: Android back gesture exits at once; a tap on the dimmed backdrop = Keep watching; Exit goes through `history.back()`; the modal adds **no** history entry; focus is trapped inside it | Back closes the modal first | Back already means "leave the reel" (D8); keep one rule |
| F6 | 2026-12-04 | Fix M1/M2 by giving the reel its own landing teardown that **never** calls `atlas.zoomToWorld()` or `_syncUrl('push')` | Re-zoom to the saved cluster after `_returnToLandingHome()` | The Atlas never changes while the reel runs, so not touching it is simpler and cannot flash the World View |

## 1. Problem & Root Cause

All three were reproduced live on `http://localhost:8123/` (2026-12-04, `20261204` @ `1176205`).

**M1 — Exit from a zoomed cluster lands on the World View and adds a history entry (breaks D15).**
- Steps: open `/?atlas=ross_sea` → `✦ Screensaver` → `Esc`. Result: URL `/`, World View; the `?reel` entry was replaced by a new `/` entry (Forward history lost).
- Root cause: `_stopScreensaver()` calls `_returnToLandingHome()` (`ts/app.ts:4218`). That helper was written for leaving an *episode*: it calls `this.atlas.zoomToWorld(true, false)` (`ts/app.ts:3626`) and `this._syncUrl('push')` (`ts/app.ts:3629`). On the popstate path it runs **before** `_applyRoute(parseAppRoute(window.location.search))` (`ts/app.ts:983`), so `location.search` is already `/` when the route is read. The `All` list view survives only because of the special `screensaverSavedAtlasView === 'list'` patch (`ts/app.ts:984`, `:4219`).

**M2 — After `Open`, Back lands on a dead `?reel=1` landing page.**
- Steps: `V` → `Open` → `?episode=electric_ray_battery` → Back → `?reel=1` (landing, no reel) → Back → `/`.
- Root cause: `_openActiveScreensaverEpisode()` calls `_stopScreensaver('open_episode')` → `_returnToLandingHome()` → `_syncUrl('push')`, which pushes a landing entry *on top of* `?reel`. The later `history.replaceState(…, epUrl)` (`ts/app.ts:4268`) then replaces that new entry instead of the `?reel` one D8 names.

**M3 — Phones and tablets have no visible way out.**
- D18 removed `✕` for all devices; on `(pointer: coarse)` the `Exit Esc` hint is hidden too (`styles.css:554`). Measured at `375×812` touch emulation: the only control is **Open** at `52×25 px` (below the `44 px` touch minimum).
- Android: the back gesture exits. iPhone home-screen app (`manifest.webmanifest` `display: standalone`) has no Back, so the only way out is to enter an episode. An idle-started reel on a classroom tablet has the same problem.

**Small items found in the same review (bundled because they touch the same lines):**
- **S1** Reload on `?reel` keeps `?reel=1` in the URL; D8 says `replaceState` drops it.
- **S2** `Open` during the crossfade opens the *next* clip (`screensaverCurrentClip` changes at the swap).
- **S3** `Open` has no accessible context (announced as just "Open").
- **S4** While the reel plays, every key except `Tab` is `preventDefault`ed (`ts/app.ts:1154`), blocking `F5`/`Ctrl+R`/`F11`.
- **S5** `location.search.includes('reel')` (`ts/app.ts:4227`) should be `URLSearchParams.has('reel')`; comment "all 5 Hero Foragers" (`ts/screensaver.ts:186`) should say 6; `README.md` lacks `V` / Ocean Reel.
- **S6** The shipped feature's Part D says the Back / `Open` live checks passed with 0 Must-Fix; M1/M2 reproduce at once. Correct the record.

## 2. Proposed Fix & Files Touched

### 2.1 M1 + M2 — a reel-specific landing teardown (`ts/app.ts`)
- Split `_returnToLandingHome()` into:
  - `_resetToLandingState()` — everything it does today **except** `this.atlas.zoomToWorld(...)` and `this._syncUrl('push')`.
  - `_returnToLandingHome()` — calls `_resetToLandingState()`, then `zoomToWorld` + `_syncUrl('push')` exactly as today (all non-reel callers unchanged).
- `_stopScreensaver(reason)` calls `_resetToLandingState()` only. The Atlas (cluster zoom, `All` list) was never touched during the reel, so it is already "as the visitor left it"; remove the `screensaverSavedAtlasView` patches at `:984` and `:4219` if the live check confirms the list view survives without them (keep them otherwise).
- Exit order is unchanged: `Esc` / Exit / leaving full-screen → `history.back()` → `popstate` → `_stopScreensaver('popstate')` → `_applyRoute(...)` with the restored URL (e.g. `?atlas=ross_sea`).
- `Open` / **Dive in**: `_stopScreensaver('open_episode')` (no push) → `history.replaceState(null, '', epUrl)` now replaces the `?reel` entry itself → history `[…, ?atlas=ross_sea, ?episode=…]`; one Back returns to the cluster.

### 2.2 M3 — the touch "Leave the Ocean Reel?" modal
**Trigger (F1, F4):**
- A `pointerup` with `pointerType` `touch` or `pen` while `screensaverActive`, not on a visible pill button, and no modal open → open the modal. Opening on `pointerup` (not `pointerdown`) and ignoring modal button activations for the first `300 ms` stops the same tap from also pressing a button that appears under the finger.
- If the pill is visible and the tap lands on **Open**, Open works as today (no modal).
- Mouse/keyboard: unchanged (reveal pill; `Esc` exits).

**While open:**
- Freeze the reel: a reel-only freeze flag (`screensaverPromptOpen`) that skips `_update`, `_syncSoundscape` and `_stepScreensaver` in `_loop`. **Do not** use `_setPaused()` (`ts/app.ts:1517`): it calls `narrator.resumeInterrupted(...)` and hero-inspect logic the reel must not touch.
- `audio.setDucking(true)`; restore on resume.
- Hide the pill (it reappears for 3 s on resume, per D6).
- Snapshot the current clip id and title when the modal opens; **Dive in** uses the snapshot (also fixes S2 for touch). If the tap landed mid-crossfade, the snapshot is the clip still on screen.

**Modal anatomy (`index.html`, after `#screensaver-pill`):**
```html
<div class="reel-prompt hidden" id="reel-prompt" role="dialog" aria-modal="true"
     aria-labelledby="reel-prompt-title" aria-describedby="reel-prompt-sub">
  <div class="reel-prompt-backdrop" data-reel-prompt="keep"></div>
  <div class="reel-prompt-card">
    <p class="reel-prompt-kicker">Ocean Reel paused</p>
    <h2 class="reel-prompt-title" id="reel-prompt-title">Leave the Ocean Reel?</h2>
    <p class="reel-prompt-sub" id="reel-prompt-sub">Paused on <strong id="reel-prompt-clip">Thresher</strong></p>
    <button class="reel-prompt-dive" id="btn-reel-dive">▶ Dive in: <span id="reel-prompt-dive-name">Thresher</span></button>
    <div class="reel-prompt-row">
      <button class="reel-prompt-keep" id="btn-reel-keep">Keep watching<span class="reel-prompt-timer"></span></button>
      <button class="reel-prompt-exit" id="btn-reel-exit">Exit reel</button>
    </div>
    <div class="reel-prompt-idle hidden" id="reel-prompt-idle"><!-- idle-started reels: Auto-start when idle [On|Off] switch, moved here from the pill on touch --></div>
  </div>
</div>
```

**Visual design (`styles.css`, tokens from `:root`):**
- Backdrop: frozen reel frame behind `backdrop-filter: blur(6px)` + `rgba(2, 8, 18, 0.55)` tint; fades in over `200 ms`.
- Card: `var(--glass-bg-modal)` with `var(--glass-border)`, `var(--glass-highlight)`, `var(--glass-shadow)`, `border-radius: 22px`, `width: min(360px, calc(100vw - 40px))`, centred; rises `12 px` + fades in over `220 ms` (no bounce).
- Type: kicker `Plus Jakarta Sans` `0.72rem` caps, `var(--cyan)`, `letter-spacing: 0.12em`; title `Outfit` `1.35rem` `700` `#f0f9ff`; sub `0.9rem` `rgba(210, 236, 255, 0.8)` with the clip name in `#fff`.
- **Dive in** (primary): full width, `56 px` tall, `border-radius: 16px`, cyan gradient `#38e8ff → #0ea5e9`, dark-navy text `#04202e`, soft cyan glow.
- **Keep watching** (default focus): `48 px` tall, glass button with a cyan border; a `3 px` cyan bar along its bottom edge drains over `10 s` (F3).
- **Exit reel**: `48 px` tall, text-weight button, `rgba(210, 236, 255, 0.75)`, no fill; turns coral `#ff8a7a` on focus/press.
- Every button `≥ 44×44 px`; focus rings `2 px var(--cyan)`.
- Respects safe-area insets (`env(safe-area-inset-*)`) on phones.

**Actions:**
| Input | Result |
| :--- | :--- |
| **Dive in** | Close modal → `_openActiveScreensaverEpisode(snapshotId)` (§2.1 history fix applies) |
| **Keep watching**, backdrop tap, `Esc` (if a keyboard is attached), or 10 s timeout | Close modal → unfreeze → un-duck → reveal pill for 3 s |
| **Exit reel** | Close modal → `_exitScreensaverViaHistory()` → same path as `Esc` (returns to the Atlas as left, exits owned full-screen) |
| Android back / `popstate` while open | Close modal and stop the reel in one step (F5) |
| Tab hidden while open | Timer keeps running; on return the reel resumes if it expired |

**Focus:** on open, focus **Keep watching**; `Tab` cycles inside the card; on close, blur (focus returns to `body`, matching today's reel). `aria-modal="true"`; the pill and canvas get `inert` while open.

**Constants (`ts/screensaver.ts`):** `SCREENSAVER_TOUCH_PROMPT_MS = 10_000`, `SCREENSAVER_TOUCH_PROMPT_ARM_MS = 300`.

**Pure helper (testable, `ts/screensaver.ts`):**
```ts
export type ReelTapAction = 'ignore' | 'reveal_pill' | 'open_prompt';
export function classifyReelTap(input: {
  pointerType: string;      // PointerEvent.pointerType
  onPillControl: boolean;   // tap landed on a visible pill button
  promptOpen: boolean;
}): ReelTapAction;
```
`mouse` → `reveal_pill`; `touch`/`pen` on a pill control → `ignore` (the button handles it); `touch`/`pen` elsewhere with no prompt → `open_prompt`; anything while the prompt is open → `ignore`.

### 2.3 Small items
- **S1** ~~On initial load, `replaceState` the URL without `reel`.~~ **No code needed:** the constructor's existing `this._syncUrl('replace')` (`ts/app.ts` init) already rewrites `/?reel=1` to `/` on load (verified live 2026-12-04). The earlier observation was a reel still running in that tab.
- **S2** Mouse `Open` click during `screensaverFadePhase === 'out'` is ignored (touch already uses the snapshot).
- **S3** `#btn-screensaver-open` gets `aria-label="Open <shortTitle>"`, updated with the pill title.
- **S4** In the reel keydown branch, `preventDefault()` only for keys the app binds (letters/digits/Space/arrows); let `F5`, `F11`, `Ctrl`/`Meta` combos through.
- **S5** `URLSearchParams.has('reel')` at `ts/app.ts:4227`; fix the comment at `ts/screensaver.ts:186`; add `V` and the reel (incl. the touch modal) to `README.md` keyboard/controls; update the `REQUIREMENTS.md` Ocean Reel line.
- **S6** Append D21–D23 (= F1/F2/F3 summary) and M1–M3 to `plans/episodes/shipped/screensaver-mode/DESIGN.md` §13 Post-Implementation Findings, and annotate its Part D live-check row as corrected by this fix.

### 2.4 Files touched
`ts/app.ts` · `ts/screensaver.ts` · `index.html` · `styles.css` · `tests/screensaver.test.ts` · `README.md` · `REQUIREMENTS.md` · `plans/episodes/shipped/screensaver-mode/DESIGN.md` (record only).

### 2.5 Tests (`tests/screensaver.test.ts`)
- `classifyReelTap` truth table (mouse / touch / pen × on-pill / off-pill × prompt open / closed).
- Constants: `SCREENSAVER_TOUCH_PROMPT_MS === 10_000`, `SCREENSAVER_TOUCH_PROMPT_ARM_MS === 300`.
- `seekDiverToStep` hygiene for every `SCREENSAVER_DIVER_CLIPS` entry: no popups, no active spotlight, `phase !== 'COMPLETE'` after the seek (gap found in review).
- Routing: `parseAppRoute('?atlas=ross_sea&reel=1')` keeps `atlas: 'ross_sea'` (already covered) — the exit-route behaviour itself is DOM-bound and is verified in the browser check below.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** The `idleReel` setting is only written when the user flips the switch (pill or modal); a missing field still reads as `true`. Speed / X-Ray / sound saved settings are untouched by the modal.
- [x] **Idempotency & Re-Entry:** Opening the modal twice is impossible (`classifyReelTap` returns `ignore` while open); `_stopScreensaver` stays idempotent; a `popstate` while the modal is open closes it once and stops the reel once.
- [x] **History & Focus Hygiene:** Exactly one `?reel` entry per reel session; the modal adds none; Exit/Esc/Back return to the exact prior landing URL (`/`, `?atlas=<id>`, list view); Dive in replaces `?reel`; focus is trapped in the modal and released to `body` on close; `inert` on pill and canvas while open.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** `episode-platform-and-ux-spec.md` — `Esc` hierarchy (modal first, then reel), touch targets `≥ 44 px`, keyboard parity documented in `#shortcuts-popover` and `README.md`. The freeze stops `state.time` only while the modal is open (a deliberate user pause, like the app's existing pause), so the ambient-motion rule does not apply.
- [x] **Factual claims & telemetry:** N/A — the modal shows only UI copy and existing `shortTitle` / diver `shortLabel` strings.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | Pass | 2026-12-04 | 313/313 tests across 45 suites (3 new in `tests/screensaver.test.ts`) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | Pass | 2026-12-04 | **M1:** from `?atlas=ross_sea`, `Esc` and Back both return to `?atlas=ross_sea` with the cluster still zoomed; from the `All` list, `Esc` keeps the list. **M2:** `Open` → `?episode=swordfish_bullet_time` → one Back → `?atlas=ross_sea`. **M3** (`390×844` touch emulation, touch `pointerup`; `768×1024` layout): tap opens the modal with focus on Keep watching and canvas `inert`; reel frozen 9 s on the same clip; 300 ms arm delay ignores an instant Exit; a second tap while open is ignored; Keep watching, backdrop, `Esc` resume; 10 s auto-resume; Exit → `/`; Dive in → `?diver=weddell`, one Back → `/`; Back while open stops the reel and closes the modal; idle-started reel shows the switch, which syncs with the pill switch and persists `idleReel`. Buttons 56/48/48 px. **Desktop mouse:** a click only reveals the pill. **S1/S3** confirmed (`Open Swordfish` label). Console: only the pre-existing service-worker registration error the pane logs on every load. Not covered: real full-screen (the pane refuses it) — check `Exit reel` leaving full-screen in desktop Chrome. |
| Local checkpoint commit (`fix(ocean-reel-exit-fixes): implemented`) | Done | 2026-12-04 | `3fb5e91` (implemented), then review fix commit (see below) |
| `/grill-this 20261204` | Pass | 2026-12-04 | Commit reviewed: `3fb5e91` vs merge-base `1176205`. Verdict: **Clean — 0 Must-Fix.** 1 Should-Fix resolved: `screensaverCurrentClip` was never cleared on stop, so a touch tap in a later session's first ~300 ms could show/open the previous session's clip → cleared in `_stopScreensaver` (verified live). 1 nit resolved (redundant `lastFrame` reset removed). Deferred: no automated regression for M1/M2 (DOM/history-bound; covered by the live browser check); the Hero Forager seek test does not include the app's spawned creatures. |
| `/audit-me plans/fixes/ocean-reel-exit-fixes 20261204 http://localhost:8123/` | Pass | 2026-12-04 | Commit reviewed: `294fe11` vs `1176205` at `1280×800`, `768×1024` and `390×844` (touch emulation). Verdict: **0 Must-Fix.** Behaviour matches F1–F6 and §2.2; frozen reel does not re-render (render only on `renderDirty`); touch `Open` now `68×44 px` with `aria-label`. Deferred (Nice-to-Have): pill and prompt ignore `env(safe-area-inset-bottom)` for the pill (pre-existing, iPhone home indicator); no `prefers-reduced-motion` handling for the drain bar (D12 deferral); real full-screen `Exit reel` still to confirm in desktop Chrome (pane refuses full-screen). |
