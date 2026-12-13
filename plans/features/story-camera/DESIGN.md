# Feature Spec: Story Camera + Pinch-Zoom World (`story-camera`)

> Copied from [`FIX_TEMPLATE.md`](../../fixes/FIX_TEMPLATE.md). Features share the fix lifecycle. Do not modify production code until signed off (*"Fix spec approved"*). Prototype: [`./preview.html`](./preview.html) (open it on a phone and pinch).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-13 | Vijay: "ok..please do..." (asked for this DESIGN.md + preview) |
| 2a — Build & Polish | Pending | | Orca pilot first (§2.8) |
| 2b — Checkpoint & Review | Pending | | Commit (`feat(story-camera): implemented`): |
| Archived | Pending | | |

- **Track:** `Both` (A: gestures, keys, hit-testing, focus; B: renderer transform, pill/callout clearance, continuity)
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md), [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md), [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md), [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md), [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md)

## Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-13 | Pinch/drag ships **with** the story camera, not after it | Auto-camera only, pinch later | Vijay: kids pinch first. Today a pinch zooms the whole page (§1.4), so pinch is a fix, not an extra |
| 2026-12-13 | Desktop framing = the "whole world"; phones view a window onto it | Separate phone layouts per episode | One world, one truth; no per-episode phone art |
| 2026-12-13 | Pilot on `orca_wave_wash`, then roll out episode by episode behind a per-episode flag | Big-bang across ~25 episodes | The text split (§2.5) is per-episode work; the pilot proves the transform, gestures and hit-testing first |

## 1. Problem & Root Cause

### 1.1 Phones see a crop, not a smaller world
- The canvas draws at **1 world px = 1 CSS px**: `pxPerMeter` is fixed at 4.5 (`ts/app.ts:247`), the only context transform is DPR (`ts/renderer.ts:1460`), and episode bodies use hard-coded sizes (e.g. orca `scale = 1.66`, `ts/render/episodes/cetaceanPack.ts:867`).
- Episode layouts are fractions of the viewport plus a horizontal anchor: `anchorX = max(260, 0.56·W)` (`ts/simEngine.ts:855`). Aerial projection is `screenX = anchorX + worldX − cameraX` (`ts/episodes.ts:2311`).
- `cameraX` is reset to 0 for episodes (`ts/app.ts:2381`, `4351`) and no episode stepper moves it. Only dive phases ease it toward the hero (`ts/simEngine.ts:4134`, `4896`).
- `isCompactCanvas()` (`ts/render/hudLayout.ts:98`) only shrinks pills and cards. The one per-episode phone framing hack is `cuttlefishStageLift()` (`hudLayout.ts:129`).

### 1.2 Orca example at 390×844
At `W = 390`, `anchorX` clamps to 260. The floe (world x 46 ± 146) spans screen x 160–452 and runs off the right edge. The seal sits at ≈ 314. The pod's surge starts at screen x ≈ −65 (off the left edge). The fast-ice refuge is at x ≈ 550 (off-screen). The frame is effectively locked on the floe and seal. Evidence (captured 2026-12-13, outside the repo): `/data/agent-home/portrait-framing-shots/`.
- **Ch 2 surge:** the 4-abreast line's tails are cut at the left edge.
- **Ch 3 wash-off (~66 s):** the pod is split to the far left, the seal is on a clipped floe at the right, and the wash itself is unreadable.
- **Ch 4:** mostly empty sea. The escape or capture happens off-screen right, and the coast is never in frame.
- **1440×900:** everything fits.

### 1.3 Existing zoom precedent
The 2× X-Ray Inspect Zoom (`computeEpisodeHeroInspectTransform`, `ts/renderer.ts:353`; `HeroInspectTransform {s,t,px,py,dx,dy}`, `ts/data.ts:1746`) magnifies **one hero animal** and already carries a hit-test path for zoomed features (`hitTestScene`, `ts/renderer.ts:388`). The story camera is a **whole-world** transform that composes outside it (§2.9).

### 1.4 Pinching today breaks the page
`index.html:5` is `width=device-width, initial-scale=1.0, viewport-fit=cover` (user scaling allowed), and `#ocean-canvas` (`styles.css:77`) has no `touch-action`. A child's pinch zooms the **whole page**, HUD and Story Dock included. It leaves the screen stuck zoomed and blurry, with no obvious way back.

## 2. Proposed Feature & Files Touched

### 2.1 One world stage, one transform
- **Stage size:** on non-compact viewports the stage is the real viewport (today's behaviour, camera scale `1`). On compact canvases (`isCompactCanvas()`: portrait phones **and** landscape phones), the stage is a **virtual 1440×900**. Episode renderers, `resolveEpisodeFeatureWorldPos`, spotlights and hit-testing all receive the stage size, not the phone's size, so the phone world equals the desktop world (the compact-only branches inside renderers stop firing for camera-enabled episodes).
- **Camera:** `cam = { cx, cy, s }`, with `(cx, cy)` the stage point at the centre of the usable band and `s` = screen px per stage px.
  - World pass: `ctx.setTransform(dpr·s, 0, 0, dpr·s, dpr·(bandCx − s·cx), dpr·(bandCy − s·cy))`.
  - `worldToScreen` / `screenToWorld` are pure and exact inverses (unit-tested round trip).
- **Usable band:** screen area between the measured top HUD inset and the Story Dock top (`HudLayout`, fallback insets otherwise). Story focus is centred in this band, never behind the dock.
- **Outside the stage:** at low zoom on portrait, the area beyond the 1440×900 stage shows the episode's water gradient extended plus a soft vignette edge (no hard black bars).

### 2.2 Story-camera target
- New table `STORY_CAMERA_SUBJECTS`: each spotlight `featureKey` (`SPOTLIGHTS`, `ts/simEngine.ts:1707–1718` for orca) lists the **subjects** that must be in frame for that beat. Example: `orcawash_wash_off → [orcawash_wash_off (seal), orcawash_abreast_formation (pod), orcawash_shrinking_floe]`.
- **Target rect** = bounding box of the subjects' live positions (`resolveEpisodeFeatureWorldPos`, `ts/episodes.ts:11041`), padded 12 % per side, with a minimum size of 420×300 stage px.
- **Target zoom** = fit the rect into the usable band, clamped to `[sStoryMin, sStoryMax]` (§2.6).
- **Between beats** the previous beat's subjects stay in the target until the next spotlight's `minElapsedSec`. Chapter starts use the chapter's first beat.
- **Easing:** a critically damped spring on `cx`, `cy` and `log s` (time constant 0.7 s; max pan 900 stage px/s; max zoom rate 1.6×/s).
- **Dead zone:** the camera does not pan while the target centre stays inside the middle 30 % × 30 % of the band, so idle swimming never makes the view jitter.
- **Continuity:** the camera is screen-only. It never feeds back into the simulation, so the C⁰ chapter-seam invariants are untouched. Chapter jumps (`1–4`) ease the camera (no cut) unless `prefers-reduced-motion` (§2.7).

### 2.3 Gestures (touch and pen; `pointer*` events on `#ocean-canvas` only)
| Input | Result |
| :--- | :--- |
| **1 finger, moved < 8 px and lifted < 300 ms** | **Tap** → `hitTestScene` at `screenToWorld(point)` → existing target and fact-card behaviour |
| **1 finger, moved ≥ 8 px** | **Drag** → pan; enters `USER` mode; never fires a tap |
| **2 fingers** | **Pinch** → zoom about the pinch midpoint (the world point under the fingers stays under the fingers) plus pan by midpoint motion; enters `USER` mode |
| **Double-tap on open water** (2 taps ≤ 300 ms, ≤ 24 px apart, first tap hit nothing) | Return to story view (`RETURNING`) |
| Tap on a target | Acts immediately (no double-tap wait on targets, so taps never feel laggy) |

- **Pinch momentum:** none. Drag fling: light, a 250 ms decay, so nothing drifts on its own.
- **CSS:** `#ocean-canvas { touch-action: none; }` only. The viewport meta stays unchanged, so the HTML HUD panels keep the browser's accessibility zoom. A pinch that **starts on HUD chrome** still zooms the page (accepted; §4 risk R5).

### 2.4 Follow vs user control
```mermaid
stateDiagram-v2
  [*] --> FOLLOW
  FOLLOW --> USER: drag / pinch / wheel / +/-
  USER --> USER: more input (idle timer resets)
  USER --> RETURNING: idle 4.5 s OR next key beat (new spotlight / chapter) OR double-tap OR "Follow story" OR key 0
  RETURNING --> FOLLOW: eased 1.2 s to story target
  RETURNING --> USER: new input
```
- **"Follow story" pill** (bottom-right of the band, above the Story Dock, 44 px touch target) shows only in `USER` mode. It carries a 4.5 s countdown ring so children see that it comes back.
- **The key beat wins:** if a spotlight fires while the child is exploring, the camera returns at once (the key moment is never missed). Rationale: the story is the product; free exploration is the reward between beats.
- **Ocean Reel screensaver and summary modal:** always `FOLLOW`, input ignored.

### 2.5 World pass vs fixed-size screen pass (the main cost)
The episode renderers make ~134 canvas `fillText` calls (`sensoryReef` 38, `pelagicHunters` 27, `deepTinyLife` 23, `cetaceanPack` 18, `polarAbyssal` 15, `renderer.ts` 11, shared 2). Under zoom, text drawn in the world pass would shrink to unreadable at `s = 0.3` or balloon at `s = 2.5`. Rule:
1. **World pass** (scaled): water, ice, animals, X-Ray glass, wakes and bubbles. No text, no pills, no HUD-like insets.
2. **Screen pass** (identity transform, after the world pass):
   - X-Ray pills and labels via `layoutXrayOrganPills()`, fed `worldToScreen(anchor)`, with live-HUD exclusions unchanged.
   - Spotlight rings and badges (ring radius `= max(radiusPx·s, 44)`).
   - Tier 4 cards and insets (e.g. the orca side-profile Wave-Lift inset `drawSideProfileWaveInset`) at fixed screen positions.
   - The scale bar.
3. **Mechanism:** world drawers push labels to a per-frame `screenLabels` queue (`{worldX, worldY, text, style}`) instead of calling `fillText`. The renderer drains it in the screen pass. Pilot converts only `cetaceanPack.ts` orca paths.
4. **Scale bar honesty:** the "10 m • ~75° Aerial Drone" bar (`cetaceanPack.ts:3327`) keeps its label and changes its **length** to `10 m · pxPerMeter_aerial · s`, so the on-screen number stays true at every zoom.

### 2.6 Zoom limits
| Viewport | `sFit` (whole stage) | `sStoryMin` / default / `sStoryMax` (camera) | User min / max |
| :--- | :--- | :--- | :--- |
| Desktop (stage = viewport) | 1 | 1 / 1 / 1.8 | 1 / 2.5 |
| Portrait phone 390×844 | 0.27 (letterboxed whole world) | 0.5 / fit target rect / 1.6 | `sFit` / 2.5 |
| Landscape phone 844×390 | 0.43 | 0.5 / fit / 1.6 | `sFit` / 2.5 |

- At `sFit` the child sees the entire desktop world, as Vijay asked, with tiny animals. The camera itself never goes below 0.5 on phones, so story moments stay legible.
- Desktop by default looks exactly like today, because the camera is pinned at `s = 1` and centred until the user zooms in.

### 2.7 Desktop and keyboard parity
- **Trackpad pinch** (`wheel` with `ctrlKey`) and **Ctrl+scroll** zoom about the cursor. Plain wheel is ignored on the canvas (no hijacking of scroll).
- **Mouse drag** pans only when `s > sFit` (desktop default `s = 1` → drag does nothing, clicks unchanged).
- **Keys:**
  - `+`/`=` zoom in, `-` zoom out (×1.25 steps about the band centre).
  - `0` returns to the story.
  - Arrow keys stay as they are (episode switching).
  - All of these are free today (grep 2026-12-13); README shortcuts updated.
- **`prefers-reduced-motion`:** a larger dead zone (50 %), easing replaced by a 250 ms cross-fade cut per beat, and no fling.

### 2.8 Rollout
1. **Pilot:** `orca_wave_wash` only, behind `STORY_CAMERA_EPISODES = new Set(['orca_wave_wash'])`. Other episodes keep camera identity (`s = 1`, stage = viewport) but **do** get `touch-action: none` plus snap-free drag, so a pinch no longer zooms the page.
2. **Orca Ch 1 side view:** `computeOrcaSpyhopSideLayout` (`ts/episodes.ts:2377`) uses viewport fractions. Under the virtual stage it lays out against 1440×900, so it becomes world content and the camera frames it like any other beat. Verify the spy-hop cutaway still reads at `s ≈ 0.5`.
3. **Rollout:** one episode per change, converting its `fillText` and insets to the screen pass, adding its `STORY_CAMERA_SUBJECTS`, and checking `/check-ui` at 390×844 and 1440×900.
4. **Hero Divers** (dive phases already move `cameraX`): out of scope for the pilot. Later they get pinch on top of their existing follow camera.

### 2.9 Composition with Inspect Zoom and hit-testing
- Final transform = `camera ∘ inspect`. The inspect zoom stays a hero-only magnification inside the world pass, and `hitTestScene` receives `screenToWorld(point)` and then applies its existing inspect path unchanged.
- Starting inspect forces `FOLLOW` with the hero as the only subject (open question Q2).

### 2.10 Files touched (pilot)
| File | Change |
| :--- | :--- |
| `ts/render/storyCamera.ts` (new) | Pure: stage size, `worldToScreen`/`screenToWorld`, target rect from subjects, spring step, dead zone, clamp |
| `ts/ui/canvasGestures.ts` (new) | Pointer → `tap`/`doubleTap`/`pan`/`pinch` events; pure reducer for the `FOLLOW/USER/RETURNING` state machine |
| `ts/renderer.ts` | Stage size plumbing, world-pass transform, screen-pass drain (`screenLabels`), letterbox fill |
| `ts/render/episodes/cetaceanPack.ts` | Orca labels, inset and scale bar moved to the screen pass |
| `ts/simEngine.ts` / `ts/episodes.ts` | `STORY_CAMERA_SUBJECTS` for orca; stage-size args to `createEpisodeTripState`/`resolveEpisodeFeatureWorldPos` |
| `ts/app.ts` | Wire gestures, keys `+ - 0`, `screenToWorld` before `hitTestScene` (`app.ts:3519`), reset camera on episode start |
| `index.html`, `styles.css` | "Follow story" pill; `#ocean-canvas { touch-action: none }` |
| `tests/storyCamera.test.ts` (new), `tests/ui/smoke.ui.ts` | Round trip, clamps, dead zone, state machine; smoke: pinch does not change `visualViewport.scale`, tap still opens a fact card at 390×844 |
| `README.md`, `REQUIREMENTS.md` | Shortcuts and gestures; shipped behaviour |

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** camera mode is session state only (not persisted). Starting an episode with no camera argument enters `FOLLOW` and does not touch X-Ray, voice or other stored toggles.
- [ ] **Idempotency & Re-Entry:** re-routing to the already playing episode (`popstate`, Atlas re-select) keeps the camera mode and position. A chapter jump enters `RETURNING`, not a reset to `sFit`.
- [ ] **History & Focus Hygiene:** zooming never writes history. The "Follow story" pill is a real `<button>` that does not steal focus while hidden (`hidden` + `inert`). `Esc` hierarchy unchanged (camera mode is not an overlay).

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **`canvas-callouts-spec.md`:** pills and Tier 4 cards stay in the screen pass with the live-HUD exclusions. Anti-overlap is computed on transformed anchors. Pills whose anchor is off-screen are hidden, not clamped to the edge (open question Q3).
- [ ] **`episode-pacing-and-continuity-spec.md`:** the camera is screen-only, so the sim's C⁰ seams are unchanged. Camera motion is itself continuous (no cuts except under reduced motion). Ambient `state.time` motion continues while zoomed.
- [ ] **`episode-platform-and-ux-spec.md`:** spotlights, targets and fact cards stay reachable at every zoom (hit radius ≥ 22 px screen). Keyboard parity via `+ - 0`. The Ocean Reel stays in `FOLLOW`.
- [ ] **`dimensional-rendering-spec.md`:** cached sprites are drawn under the transform (no re-rasterising per zoom step). Bokeh and haze remain in screen-depth order. No live blur filters added.
- [ ] **`x-ray-spec.md`:** glass shell and skeleton scale with the world. Pills stay upright and fixed-size in the screen pass.
- [ ] **Factual claims & telemetry:** no new claims. The scale bar length tracks `s`, so "10 m" stays true (§2.5).

## 4. Risks & Open Questions
- **R1 Motion sickness / busy camera:** mitigated by the dead zone, the spring, rate caps and the reduced-motion cut mode. Test on a real phone.
- **R2 Pill crowding at low zoom:** at `s ≈ 0.5` anchors bunch up, so pills for subjects within 40 px merge to the strongest (spotlight first) or hide.
- **R3 Ch 1 side-view fractions:** fine under the virtual stage, but any renderer still reading the **real** viewport size will misplace content. Grep each migrated drawer for `this.width`/`viewportWidth` usage.
- **R4 Performance:** drawing the full 1440×900 stage on phones. Fill cost is bounded by canvas pixels; cull off-band objects in the pilot if the frame time is above 8 ms.
- **R5 Pinch starting on HUD chrome** still zooms the page. Accept, or later add `touch-action: pan-y` to the Story Dock.
- **Q1:** Should the camera ever choose a zoom tighter than the default on desktop for small key moments (e.g. the seal's S-turn), or stay at `s = 1` unless the user zooms?
- **Q2:** When the 2× Inspect Zoom starts while the user is panned away, jump to `FOLLOW` (proposed) or keep the user's view?
- **Q3:** Off-screen subject during a key beat in `USER` mode: return immediately (proposed) or show an edge arrow ("Orcas →")?
- **Q4:** Idle return 4.5 s (proposed) vs 3 s for younger kids?

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; also 844×390, 1440×900; gestures, `Esc`, Back) | | | Pinch does not change `visualViewport.scale`; tap opens a fact card under zoom |
| `npm run test:ui` | | | Shared UI and canvas touched |
| Local checkpoint commit (`feat(story-camera): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/features/story-camera` | | | |
| `/check-ui plans/features/story-camera <base-branch> <url>` | | | Orca at 390×844 and 1440×900, each chapter: key action in frame |
