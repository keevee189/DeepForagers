# Feature Spec: Shrinking HUD Panels (`hud-shrink-panels`)

> **How to use:** *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(hud-shrink-panels): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (→ `plans/features/shipped/hud-shrink-panels/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-21 | *"Spec approved"* — ready for Phase 2a |
| 2a — Build & Polish | Done | 2026-12-21 | Verified live; `/verify-build` started |
| 2b — Checkpoint & Review | PASS | 2026-12-21 | Commit (`feat(hud-shrink-panels): implemented`): `35a41a3` |
| Archived | Done | 2026-12-21 | Archived to `plans/features/shipped/hud-shrink-panels/` |

- **Track:** `Both` — mainly Track A (UI / state); Track B only for X-Ray pill clearance and the standards text.
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md) §2, [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md) §1.6
- **Mockup:** [`mockup.html`](./mockup.html) — open and shrunk states, for a Hero Diver and an episode.

### Decision Log
**Agreed with Vijay**
- `2026-12-21` · Ideation · Reduce HUD information overload, especially for new users, and give the space back to the animation.
- `2026-12-21` · Ideation · Panels **open big at the start, then shrink to something small that expands on click** · Rejected: moving everything into an episode menu (new users rarely open menus, and live values teach only while visible).
- `2026-12-21` · Ideation · Same pattern for the mission card and the Hero Diver vitals, **5 s in** · Rejected: 2 s (the globe fly-in alone takes ~2.2–2.5 s).
- `2026-12-21` · Ideation · **Desktop and tablet only**; phones keep today's layout.
- `2026-12-21` · Ideation · **Depth view shrinks to a narrow strip**, with **a second narrow strip of essential vitals** (*"i do like the depth view, we can may be shrink its width to a narrow strip. The rest can be just another narrow strip of essential vitals"*) · Replaces: depth ruler left unchanged.
- `2026-12-21` · Ideation · This is a feature change and gets a spec.

- `2026-12-21` · Spec patch (after approval) · **A click anywhere on a panel toggles it**, expand ↔ shrink, on all four panels (*"for the depth and essential vitals, i cannot click to close the view. click essentially acting as a toggle there"*) · Replaces: only the small shrink button closed a panel, which sat far from the cursor on the left-hand panels.
- `2026-12-21` · Spec patch (after approval) · **Remove the visible `–` icon** (*"if you are convinced, we can remove '-' as it looks like an eye sore"*) · The click toggle is natural without it; keyboard and screen-reader access stays through a visually hidden button.
- `2026-12-21` · Phase 2a polish (from Vijay's 12:34 recording) · **Move globe `↺` button to the card's bottom row** (`.globe-card-footer`) so two clicks at the same 📍 spot expand and then shrink instead of hitting `↺`.
- `2026-12-21` · Phase 2a polish (from Vijay's 12:34 recording) · **Give `.hud-panel-big` fixed inner widths (`flex-shrink: 0`)** so contents reveal cleanly without reflow during the `280 ms` expand/shrink transition.
- `2026-12-21` · Phase 2a polish (requested by Vijay) · **Render the live diver silhouette marker on the shrunk depth strip** (`#whale-marker-mini`) for depth perspective across all Hero Divers.
- `2026-12-21` · Phase 2a polish (confirmed by Vijay) · **Show `.globe-tooltip` only when hovering/focusing `.globe-canvas-btn`** (*"yes only when the mouse is on the globe within the panel, that way contraction or expansion of the panel does not trigger it"*).
- `2026-12-21` · Phase 2a polish (confirmed by Vijay) · **Replace Antarctic Starry Skate emoji `🪁` with `🐟`** (`ts/content.ts`, `ts/quizzes/diverTargets.ts`) so the shrunk mission pill is clear without a species name beside it.
- `2026-12-21` · Phase 2a polish (episode check) · **Pin shrunk 📍 to top-right in Rare Episodes** (`#app.is-rare-episode.globe-compact .expedition-globe-card { align-self: flex-start; }`) so an open mission card never pushes 📍 down onto the Tier 4 side card.
- `2026-12-21` · Phase 2a polish (episode check) · **Size `.mission-env-strip` columns with `minmax(max-content, 1fr) minmax(0, 1fr) minmax(max-content, 1fr)`** so `"Shallow den"` fits inside the Depth cell without shrinking the other values.
- `2026-12-21` · Phase 2a polish (confirmed by Vijay) · **Keep P1 remembering as specified** — no change to `deepforagers.hudPanels` persistence.
- `2026-12-21` · Post-review (Vijay) · **Orca Side View card stays where it is** (*"actually orca looks good too... i do not think a fix is needed"*).
- `2026-12-21` · Post-review (Claude recheck) · **Close deferred `268×44` globe item** (rechecked octopus, brinicle, and orca at `1280×800`: wide only if shrunk right after page load, then settles to `44×44`; no card needed).

**Defaults P1–P5** (proposed by Claude; confirmed `2026-12-21` by *"Spec approved"*, including a two-value vitals strip without lung volume)
- **P1 · Remembering:** an expanded depth, mission or vitals panel stays expanded in later dives. The globe is never remembered; it opens for each new experience.
- **P2 · Shrunk content:** globe → 📍 handle; mission → prey icon + hunt progress (episodes: icon + depth); vitals strip → live oxygen + heart rate.
- **P3 · Narrow tablets (`769–980 px`), Hero Divers:** mission and globe are hidden there today. They become available in shrunk form and never auto-open.
- **P4 · Glow:** a shrunk vital glows briefly at its key moment; panels never reopen themselves.
- **P5 · No new hotkey and no Settings row:** `Tab` + `Enter` and click cover it.

## 1. Problem & Root Cause
- The HUD shows everything at full size for the whole experience. Hero Divers show four cards (`.depth-ruler-card`, `.vitals-card`, `.mission-card`, `.expedition-globe-card`); episodes show the last two.
- The globe card never changes after its fly-in lands, and the Atlas already showed the location. Its hint line and the "Click any…" tip are permanent instructions.
- The only relief today is Cinema Mode (`H`), which hides everything, including the values worth watching.

## 2. Proposed Change

### 2.1 When it applies
- Viewports **`≥ 769 px` wide and `≥ 601 px` tall**. Below either limit nothing changes: no handles, no timer, today's CSS.
- All 8 Hero Divers and all 24 episodes. Not in the Ocean Reel screensaver.
- The Story Dock, top bar and Tier 4 on-canvas cards are not changed.

### 2.2 Panels
| Panel | Big (as today) | Shrunk |
|---|---|---|
| **Globe** `#expedition-globe-card` | Full card | `44 × 44 px` 📍 handle, accessible name `Show location: <place>` |
| **Depth** `.depth-ruler-card` (Hero Divers) | Full card with sparkline and tick labels | `64 px` wide strip: live depth number, zone-colored track, live diver marker and target marker. No sparkline or tick labels |
| **Mission** `.mission-card` | Full card, including the "Click any…" tip | Hero Diver: prey emoji + `1 of 3` (depth is already on the depth strip); sleep dives show 💤 only. Episode: episode icon + depth, using `depthText` when set (e.g. `Shallow den`) |
| **Vitals** `.vitals-card` (Hero Divers) | Full card | `64 px` wide strip under the depth strip: oxygen and heart rate stacked, from the same values as `#val-oxygen` / `#val-bpm` |

- Episodes with `showEnvStrip = false` show only the icon and short title when shrunk; no depth is invented.
- The whole shrunk panel is one `<button>` with `aria-expanded="false"`. Open cards show **no shrink icon**: hovering brightens the card border and shows a pointer cursor. Each open card also holds a visually hidden shrink button (`aria-expanded="true"`) for keyboard and screen-reader users; when it has keyboard focus, the focus ring is drawn around the whole card. Shrunk panels are `≥ 44 px` touch targets.
- Shrunk panels stay at their card's own outer corner: mission and globe on the right for Hero Divers; mission left and globe right for episodes.
- **The depth strip changes width, not height.** `.depth-ruler-card` is `flex: 1`, so a smaller vitals card would stretch it and make the diver marker jump. Cap it at its height from the big state, and keep the depth track at the same top and bottom in both states.

### 2.3 Timing
1. `startNewTrip()` is the single entry point. When the experience (`diver:<id>` or `episode:<id>`) differs from the previous one, set the starting states: globe big; depth, mission and vitals big (P3 excepted).
2. A **5.0 s** countdown runs in real time (`rawDt`), independent of playback speed. It holds while paused, in Cinema Mode, or while the Gemini drawer or a modal is open.
3. At 0, all big panels shrink **together** in one `280 ms` move. With `prefers-reduced-motion`, they switch without movement.
4. **Hover** on a panel holds that panel until 1 s after the pointer leaves. **Keyboard focus inside, or using a control inside** (e.g. the globe), cancels its auto-shrink for this launch. A click elsewhere on an open panel shrinks it at once (§2.4).
5. Panels the user has kept expanded (P1) skip the countdown.
6. **Same experience again** (`R`, next trip, chapter jump, `popstate` to the active route) keeps each panel as it is and starts no new countdown. Going to the Atlas and back in counts as a new launch.

### 2.4 Expanding and shrinking by hand
- **Click toggles:** clicking a shrunk panel expands it; clicking anywhere on an open panel shrinks it, without moving the cursor. Controls inside keep their own click and do not close the panel: the globe, zoom pill, `↺`, and the locomotion badge (its tooltip needs tap/focus on touch). The visually hidden shrink button (§2.2) covers keyboard and screen-reader users.
- Panels act independently, and expanding one never starts a countdown.
- Expanding the globe shows it already landed. `↺` still replays the fly-in.
- Keyboard: `Enter`/`Space` on the handle expands and moves focus to the shrink button; shrinking returns focus to the handle. `Space` there must not also toggle Play/Pause.
- `Esc` keeps its current meaning and does not shrink panels.
- If focus is inside a panel, auto-shrink does not run on it (rule 4), so focus is never lost.

### 2.5 Glow (P4)
- While vitals are shrunk, a value gets one soft `1.5 s` glow the first time in a trip that:
  - heart rate falls to `≤ 50 %` of the species' `surfaceBpm`;
  - oxygen falls to `≤ 30 %`.
- These are attention cues, not science claims: no new text and no "danger" wording. A diver that never crosses a threshold never glows. Reduced motion: static highlight, no pulse.

### 2.6 Storage
- New key `deepforagers.hudPanels`: `{ "depth": "expanded", "mission": "expanded", "vitals": "expanded" }`. Expanding by hand writes the entry; shrinking by hand removes it. Auto-shrink never writes.
- Missing, malformed or blocked storage means "nothing remembered". `USER_SETTINGS_STORAGE_KEY` is untouched.

### 2.7 X-Ray pills
- Panel state lives as classes on `#app` (`globe-compact`, `mission-compact`, `depth-compact`, `vitals-compact`). `HudLayoutObserver` already watches `#app` classes, keeps the stricter layout during the change and re-measures after `420 ms`, so the `280 ms` move must finish inside that window.
- The card element itself stays the `.hud-left > *` / `.hud-right > *` obstacle in both states. No new selectors, and no DOM reads in the frame loop.
- Expected result: pills move at most once per shrink or expand.

### 2.8 Files touched
| File | Change |
|---|---|
| `ts/ui/hudPanels.ts` (new) | Pure state reducer (launch, tick, hover, engage, toggle), storage parsing, glow thresholds |
| `ts/ui/controllers/hud.ts`, `ts/ui/controllers/domRefs.ts`, `ts/app/domCache.ts` | Shrunk values through the existing dirty-checked setters; new elements |
| `ts/app.ts`, `ts/app/bindings.ts`, `ts/app/routing.ts` | Call the reducer from `startNewTrip()`, the loop and return-to-Atlas; click, hover and focus events |
| `ts/app/keyboard.ts` | `Space` on a focused panel button does not toggle playback |
| `index.html` | Shrunk buttons and visually hidden shrink buttons |
| `styles/01-base-shell.css`, `styles/03-hud-globe.css`, `styles/06-field-guide-responsive.css` | Shrunk styles, depth height cap, `769–980 px` rule |
| `tests/hud-panels.test.ts` (new), `tests/sim-hud-xray.test.ts`, `tests/ui/smoke.ui.ts`, text catalog fixtures | See §4 |
| `rules/standards/canvas-callouts-spec.md`, `rules/standards/episode-platform-and-ux-spec.md`, `AGENTS.md`, `plans/episodes/DESIGN_TEMPLATE.md`, `plans/episodes/preview-base.html` | Describe big/shrunk HUD states in the same change (Living Directory Rule) |
| `REQUIREMENTS.md`, `README.md` | Mini-globe and HUD requirements; controls |

### 2.9 Build order
1. Globe and mission card, all experiences.
2. Hero Diver depth and vitals strips, height cap and glow.

Both land in one build branch, with a live-polish check after step 1.

### 2.10 Related work
- **`kame-challenges` (approved, not built):** its coin docks top-center beside `#zone-pill`; these panels stay at the side edges, so they do not share space. If both are built, confirm that the coin's arrival and the 5 s shrink do not happen at the same moment.
- **`live-captions` (approved, not built):** uses the Story Dock only; no overlap.

### 2.11 Known risk
At 5 s a Hero Diver is still near the surface, so vitals shrink before they get interesting. P2 (live values stay visible) and P4 (glow) are the answer. If live polish shows people still miss the lung or heart-rate story, lengthen the vitals countdown before adding more UI.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** no saved value → normal open-then-shrink; only a hand-expanded panel is stored (§2.6). No new URL flags; `hud=0` still means Cinema Mode.
- [x] **Idempotency & Re-Entry:** same-experience replay, chapter jump and `popstate` preserve panel states (§2.3.6).
- [x] **History & Focus Hygiene:** panel changes never touch the URL or history; focus moves between handle and shrink button (§2.4).
- [x] **Panel-Swap Consistency:** big and shrunk states share the same outer corner, glass surface and border (§2.2).

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable standards:** live-HUD pill clearance holds in both states and during the change (§2.7). No simulation, narration, soundscape or creature rendering changes.
- [x] **Factual claims & telemetry:** no new claims; shrunk values reuse the existing display strings (§2.2, §2.5).

## 4. Verification & Review Record

**Acceptance checks**
- [x] `1280×800`, one Hero Diver and one episode: panels open, shrink together at 5 s (±0.3 s), and expand independently.
- [x] Timer holds while paused and in Cinema Mode; it is unaffected by `2×` speed.
- [x] Hover holds a panel; keyboard focus or using an inner control cancels its auto-shrink.
- [x] On all four panels, two clicks at the same spot expand and then shrink it. Clicking the globe, zoom pill, `↺` or locomotion badge does not close the panel.
- [x] `R` and chapter jumps leave states alone; a new experience reopens the globe.
- [x] An expanded vitals panel stays expanded after a reload; the globe does not.
- [x] The depth strip keeps its height and the diver marker does not jump when panels shrink or expand.
- [x] `834×1194` Hero Diver: mission and globe are available, starting shrunk.
- [x] `390×844` and `844×390`: identical to before.
- [x] X-Ray on during shrink and expand: no pill under a panel, and at most one move.
- [x] Keyboard only: every panel can be expanded and shrunk without toggling playback.

**Automated tests:** reducer and storage cases in `tests/hud-panels.test.ts`; pill clearance with shrunk rects in `tests/sim-hud-xray.test.ts`; one smoke case (open → shrink → expand → replay).

| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-21 | 590/590 unit tests + 47/47 `test:ui` (score 0) |
| Live browser check (`1280×800`, `834×1194`, `390×844`; routing/`Esc`/Back) | PASS | 2026-12-21 | Verified on `:8129` (Antigravity server) |
| Local checkpoint commit (`feat(hud-shrink-panels): implemented`) | PASS | 2026-12-21 | `35a41a3` |
| `/check-code 20261221 plans/features/hud-shrink-panels` | PASS | 2026-12-21 | Reviewed `35a41a3`; Must-Fix: 0; deferred: check-ui (live visual transitions, tooltip feel, phone/tablet rendering, smoothness); Should-Fix → `hud-panels-frame-dialog-query`, `hud-panels-preview-template-sync` |
| `/check-ui plans/features/hud-shrink-panels 20261221 http://localhost:8129/` | PASS (Vijay accepted: T12 — "spermy and elephant looked smooth to me", 2026-12-21, real GPU) | 2026-12-21 | Reviewed `35a41a3` (Antigravity `:8129`); Must-Fix: 0; deferred: none (Claude rechecked octopus, brinicle, orca at `1280×800`: `268×44` only mid-load, settles to `44×44`; no card needed) |
