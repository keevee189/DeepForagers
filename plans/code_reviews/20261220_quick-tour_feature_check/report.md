# /check-feature — Quick Tour & Episode Highlights (`quick-tour`)

- **Spec:** `plans/features/shipped/quick-tour/DESIGN.md`
- **Reviewed:** `c2765f6` on `20261220` · live URL `http://localhost:8124` (Claude's server) · 2026-12-20
- **Reviewer:** Claude Code (check-feature, interactive gate approved by Vijay: *"go"*)
- **Rig:** Playwright headless Chromium (fresh profiles for first-load cases, `reducedMotion: 'reduce'` emulation, touch context for phone). Viewports `1280×800` and `390×844`. The built-in browser pane was hidden, so rAF there was throttled and is not used as evidence.

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T9 | First-load auto-open | R14 | PASS | Fresh `/` → opens, `deepforagers.quickTourSeen=1` (`shots/R14-autoopen-desktop.png`); reload → closed; after saving other settings → still closed; fresh `/?diver=whale` and `/?episode=brinicle&hud=0` → not opened; `?test=true` → not opened. (The "over a reel" race is the known `quick-tour-overlay-guards` card. A cold `?reel=1` load does not start the reel, so nothing more is walkable.) |
| T10 | Open paths, no stacking | R15 | PASS (Should-Fix S2) | `Q` on Atlas and in dive, `#btn-atlas-quick-tour` (landing menu closes), Settings `#btn-quick-tour` (settings popover closes, `shots/R15-from-settings-*.png`); second `Q` → still 1 modal. **Closing after a Settings-row open leaves focus on `<body>`** → S2 |
| T11 | Copy deck + pills | R13 | PASS | All 6 eyebrow/headline/body/pill strings match §2.A.3 exactly at both viewports; pills hidden at 390 px (`shots/R13-slide*-*.png`) |
| T12 | Playback, advance, interstitial, progress, Slide 6 | R16, R17 | PASS | `playbackRate 0.8` (1.63 s of media in 2.0 s); `loop:false` while auto-advancing; `ended` at 511 ms → interstitial 703–1937 ms (~1.23 s) → slide 2 at `t=0`; manual Next → no interstitial; click stage → paused + badge "Paused · Click to resume", click again → resumes; progress fill tracks (`17.8%`, `23.9%`); Slide 5 → 6 auto-advances; Slide 6 ends `paused, ended, prog 100%` and stays (+2 s), click → replays from ~0 (`shots/R17-*.png`) |
| T13 | Controls, focus, history | R18 | PASS (Should-Fix S2) | `×`, `Esc`, Prev/Next, rail segments, `←`/`→` (clamped at 1 and 6); focus → `#btn-quick-tour-close` on open, back to `#btn-landing-explorer` on close; `history.length` unchanged by open/close |
| T14 | Slide 6 handover | R19 | PASS | Desktop: `Watch Episode Highlights` secondary (x 724), `Explore Atlas` primary teal (x 916, right). Explore → closes; Highlights → tour closed + reel started (`?reel=1`, title + dismiss visible) |
| T15 | Reduced motion | R20 | PASS (spec note P2) | `reducedMotion:'reduce'`: no auto-advance (slide stays 1 after `ended`), no interstitial, `loop:true`. The video still plays, matching the Decision Log ("only Slide 6 (and reduced motion) loops"). §2.A.3 "crisp poster frames" contradicts that, so see P2 |
| T16 | Lazy load & SW cache | R21 | FAIL → Should-Fix S1 | No `.mp4` is fetched until the tour opens, then current + next only (`slide-1.mp4`, `slide-2.mp4`); SW `deepforagers-shell-v155` holds no `/media/` entries before or after the tour. **But `slide-1.jpg` (85 KB) and `kame-interstitial.png` (365 KB) download on every page load, `?test=true` and dives included**, because `index.html` gives them eager `src` → S1 |
| T17 | Episode Highlights | R22–R25, R8 | FAIL → Must-Fix M1 | Button "✦ Episode Highlights", title "Start Episode Highlights (V)"; no idle row/toggle, no visible "Screensaver" text; editorial `HERO FORAGER` / `DEEP-SEA STORY` + name, `pointer-events:none`, crossfades per clip and stays at opacity 1 for the full clip (7–9 s); `#screensaver-pill` gone (no pill on mouse move); dismiss `×` `aria-label="Exit Episode Highlights"`, `title="Exit Episode Highlights (Esc)"`, 38 px desktop / 44 px phone; Esc and × exit; phone tap → `▶ Dive in / Keep watching / Exit reel`. **At 390×844, long titles run under the × button** (`shots/R25-title-overlap-phone.png`: "Giant Larvacean — The 1-Meter…"; also "Great Barrier Reef Mass Coral Spawning…", glyph right edge 339 px vs button left 328 px) → M1 |
| T18 | 60 Hz rAF & console | Baseline | BLOCKED (rig-throttled rAF) | 0 console/page errors in every run. Headless SwiftShader is throttled: Atlas 19.0% smooth (max 367 ms) as the comparison. Tour 0.6% (max 517 ms) even with the video paused, which hints the tour's `backdrop-filter: blur(6px)` (`styles.css:847`) over the live Atlas is expensive. Needs a real-GPU sample (see "Blocked") |
| T19 | Shared-code spot checks | Drift | PASS | Settings popover opens/closes from a dive; Atlas landing menu lists Passport, Quick Tour, Shortcuts; legacy `idleReel:true` settings load cleanly and other fields survive |
| C6 | Tour state machine | R14–R20 | PASS | Timers cleared on close and nav `ts/ui/quickTourModal.ts:105-124, 425-446`; stage click ignored during interstitial `:459-461`; `ended` → advance or stop on final `:504-517`; rate re-applied on `play` / `loadedmetadata` `:482-501`. Auto-open passes hard-coded `screensaverActive:false, started:false` `:524-528`, so it relies only on `canAutoOpen()`; this is the root of the known `quick-tour-overlay-guards` card |
| C7 | Seen flag, legacy `idleReel` | R14, R23 | PASS | Separate key `deepforagers.quickTourSeen` `ts/ui/quickTourModal.ts:47-61`; `idleReel` removed from `ts/chatContext.ts`; T19 legacy load |
| C8 | SW exclusion, server media | R21 | PASS (spec note P1) | Exclusion holds because `ts/pwa.ts` `SHELL_ASSETS` only adds `dist/quickTour.js` / `dist/ui/quickTourModal.js` (cache bumped to v155). `ts/sw.ts`, which the spec names, was never changed. `ts/server.ts` adds `media/` prefix + `video/mp4`; range request → `206 Partial Content` (Safari-safe) |
| C9 | Rename / idle removal / dismiss | R22–R25 | FAIL → M1 | No leftover idle symbols; `#btn-screensaver-dismiss` wired. Title cap `max-width: min(520px, calc(100vw - 48px))` `styles.css:771` reserves only 48 px, but the phone dismiss needs 18 + 44 + gap ≈ 74 px |
| C10 | Undeclared footprint files | Drift | PASS | `ts/server.ts`, `ts/pwa.ts`, `ts/ui/passportWiring.ts` (closes landing menu on Quick Tour), `ts/quickTour.ts`, `.gitignore`, `tests/chat|pwa|screensaver` — all in service of the spec (P1) |
| C11 | Docs | R27 | FAIL → Should-Fix S3 | `README.md:178` still says *"moving the mouse shows a small corner pill with **Open**"*; the pill was removed (R25, verified T17). `REQUIREMENTS.md:223` is correct |
| C12 | Standards / `rules/skills` | Standards | PASS | Editorial title uses bundled `Outfit` / `Nunito` (`styles.css:790,803`) per canvas-callouts-spec; dismiss hit target 44 px on touch; no soundscape or narration changes |
| C13 | Clip sizes | R21 | PASS | Clips 181 KB – 1.10 MB, all within the `≤ 1–1.5 MB` budgets |
| Base | `npm run typecheck && npm run build && npm test` | Baseline | PASS | 576 / 576 |
| Smoke | `npm run test:ui` | Baseline | PASS | 49 / 49 |

## Verdict: **PASS AFTER FIXES**

One small Must-Fix (M1, a one-line CSS change). T18 (rAF) is blocked on the rig and listed below. Archival is done already, so this is a follow-up fix plus a re-check, not a re-gate.

## Brief
- Acceptance scenes: Atlas first load (fresh profile), Atlas with `?test=true`, whale dive, brinicle episode, Episode Highlights. `1280×800` + `390×844`.
- Post-spec decisions `(chat)`: every Decision Log row through the Post-2b Polish (Q shortcut, Atlas menu entry, ended-driven advance, progress bar, 0.8× + 1.1 s interstitial, Slide 6 play-once + primary Explore Atlas, dismiss button + pill removal). All are built as agreed.
- Known gaps (not reported): `quick-tour-overlay-guards`, `quick-tour-a11y-focus-trap`, `settings-popover-locator-visibility`. The slide 1/3 re-record TODOs in "Clip Delivery Workflow" were superseded by the 2026-12-20 re-record row.

## Footprint
- Feature commits `b7ddc90`, `c18ffba`, `807f4b7`, `3efca8e`, `51876bb`, `621f97c`, `c2765f6`: 24 code/doc files + 13 media files; `DESIGN.md` named about 13 (and named `ts/sw.ts`, which was not changed).
- Later commits touching the footprint: none (quick-tour is the tip).

## Requirement trace

| R# | Requirement | Status | Evidence |
| :--- | :--- | :--- | :--- |
| R13 | Copy deck, pills hidden < 640 px | built | T11; `ts/quickTour.ts:23+` |
| R14 | Auto-open once, Atlas only, not `?test=true`, separate seen flag | built (race carded) | T9, C6, C7 |
| R15 | Q / Atlas menu / Settings, no stacking | built | T10 |
| R16 | 0.8×, ended-advance, 1.1 s interstitial | built | T12 |
| R17 | Pause badge, progress, Slide 6 once + replay | built | T12 |
| R18 | Controls, focus, no history | partial (S2) | T13, T10 |
| R19 | Slide 6 CTAs | built | T14 |
| R20 | Reduced motion | built (spec wording P2) | T15 |
| R21 | Lazy media, SW exclusion | partial (S1) | T16, C8, C13 |
| R22 | Highlights rename | built | T17 |
| R23 | Idle removal, legacy ignored | built | T17, T19, C7 |
| R24 | Candidate C title | built | T17 (`shots/R24-highlights-*.png`) |
| R25 | Dismiss ×, pill removed, no overlap at both viewports | partial (**M1**) | T17, C9 |
| R26 | Sea-mist style, stable card height | built (Nice-to-have N1) | `shots/R13-*`; desktop 663 px on all slides |
| R27 | Tests & docs | partial (S3) | C11 |

## Findings

### Must-Fix
- **M1 — Phone: long Episode Highlights titles run under the red × dismiss button.** `styles.css:771` (`.screensaver-editorial-content { max-width: min(520px, calc(100vw - 48px)) }`). *Repro:* `390×844` → Atlas → `V` → wait for a long title (Giant Larvacean, Great Barrier Reef Mass Coral Spawning). *Expected:* DESIGN Track A "Panel-Swap Consistency": title "stays cleanly separated from the top-right red `#btn-screensaver-dismiss` (`×`) … on … `390×844` mobile". *Actual:* glyphs reach x = 339 under the button at x = 328–372 (`shots/R25-title-overlap-phone.png`). *Fix:* reserve the button lane, for example `max-width: min(520px, calc(100vw - 88px))` (or a `padding-right` of `calc(44px + 18px + 12px)` under the 639 px query). *Escaped:* `check-ui` (sampled a short title), smoke (`tests/ui/smoke.ui.ts:915-933` checks visibility, not geometry).

### Should-Fix
- **S1 — Quick Tour media is fetched on every page load.** `index.html:1226` (`#quick-tour-poster src=slide-1.jpg`) and `index.html:1238` (`#quick-tour-interstitial-kame src=kame-interstitial.png`) have eager `src`, so about 450 KB downloads on every visit, dives and `?test=true` included. This breaks R21 "lazy-loaded only when Quick Tour opens". *Fix:* leave `src` empty in markup and set it in `renderSlide` / on first `open()`. Also re-encode the 512 px monochrome PNG (365 KB) as WebP or a smaller PNG. *Escaped:* `check-ui` (did not inspect the network on non-tour loads).
- **S2 — Focus is lost after closing a tour opened from Settings.** `ts/ui/quickTourModal.ts:419,445`: `triggerEl` is the `#btn-quick-tour` row inside `#settings-popover`, which is closed before the tour opens. `restoreTarget.focus()` on a hidden element is a no-op, so focus falls to `<body>`. DESIGN Track A asks for focus to return "to the triggering Settings row button". *Repro:* `1280×800` dive → Explorer → Settings → Quick Tour → Esc → `document.activeElement` is `body`. *Fix:* if the trigger is not focusable after close, fall back to `#btn-explorer-menu` (or reopen Settings and focus the row). *Escaped:* `check-ui`.
- **S3 — README describes the removed pill.** `README.md:178`: replace *"moving the mouse shows a small corner pill with **Open** (jump into the clip's episode)"* with *"a top-right **×** button exits"*. *Escaped:* `check-code` docs pass.

### Nice-to-have
- **N1** — Phone card height jumps 415 → 451 px on Slide 6, because the handover buttons add a row (`.quick-tour-nav` min-height 36 px only covers one row).
- **N2** — `#quick-tour-rail` is `role="tablist"` but its children are buttons with `aria-current`, not `role="tab"`. Drop the tablist role or use tab semantics.
- **N3** — Focus is not restored after exiting Highlights with × (`activeElement` = body). Return it to `#btn-screensaver`.
- **N4** — Investigate the rAF cost of `backdrop-filter: blur(6px)` (`styles.css:847`) behind the tour on low-end GPUs (see T18).

## Blocked (for Vijay)
- **T18 rAF smoothness during Quick Tour and Episode Highlights.** Headless SwiftShader is throttled (Atlas baseline 19% smooth). I tried the built-in browser, but its pane was hidden, so frames were throttled there too. *Manual check:* on `:8123`, open `?test=true`, press `Q`, and read `#app` `data-raf-smooth-pct` / `data-raf-max-ms` after ~5 s. Compare with the Atlas idle value. Accept if within a few points.

## Test candidates
- Smoke at `390×844`: start the reel, then for each title assert that the title text's `Range.getClientRects()` do not intersect `#btn-screensaver-dismiss`. To make it deterministic, force the longest clip title through a test hook (M1).
- Smoke: load `/?test=true` and assert no request matches `/media/quick-tour/` before `Q` (S1).
- Smoke: Settings → Quick Tour → Esc → assert `document.activeElement !== document.body` (S2).
- Unit: README contains no "corner pill" text (S3; extend `tests/standards-sync`-style doc lint if one exists).

## Proposed spec corrections (for Vijay's approval)
- **P1** — §2 "Exact Files Likely Touched": replace `ts/sw.ts — ensure media/quick-tour/* is never precached` with `ts/pwa.ts — SHELL_ASSETS adds only dist/quickTour.js + dist/ui/quickTourModal.js (media/ never listed)`, and add `ts/server.ts` (`media/` static prefix, `video/mp4`), `ts/quickTour.ts`, `ts/ui/passportWiring.ts`.
- **P2** — §2.A.3 "Respect `prefers-reduced-motion: reduce`": change "keep manual controls and crisp poster frames" to "keep manual controls; the current slide's video loops in place (no auto-advance, no interstitial)" to match the 2026-12-20 Decision Log row.

## Review row
| `/check-feature plans/features/shipped/quick-tour http://localhost:8124` | PASS AFTER FIXES | 2026-12-20 | Reviewed c2765f6 on 20261220 (Claude :8124); Must-Fix: 1 (phone Highlights title under × dismiss); Should-Fix: eager tour media, Settings focus restore, stale README pill; report: plans/code_reviews/20261220_quick-tour_feature_check/report.md; deferred: none; blocked: T18 (rig-throttled rAF) |

---

# Re-check 1/2 — fixes at `91265b1` (fix commit `fbdc2cd`)

Pre-flight: clean tree on `20261220` at `91265b1`; fresh build on Claude `:8124`; `npm test` 576/576, `npm run test:ui` 49/49.

| ID | Check | Status | Evidence |
| :--- | :--- | :--- | :--- |
| M1 | Phone title vs × | PASS | `styles.css:771` → `calc(100vw - 80px)`, phone `calc(100vw - 76px)` + 12 px right padding. All 32 editorial titles injected one by one: no glyph rect within 4 px of the dismiss button at 1280×800 (max right 483 vs 1224), 390×844 (298 vs 328), 360×740 (272 vs 298, up to 4 lines) (`shots/RC-M1-phone.png`) |
| S1 | Lazy tour media | PASS | `index.html` poster / medallion `src` removed; `/?test=true` and `/?diver=whale&test=true` fetch **no** `/media/quick-tour/` request before `Q`. After `Q`: medallion + slide-1 poster/clip + slide-2 clip. The interstitial image loads (512 px natural width) and shows on auto-advance (`shots/RC-S1-interstitial.png`). `#quick-tour-poster` stays without `src` until a video-less slide needs it (`ts/ui/quickTourModal.ts:342`), and none exists today |
| S2 | Focus after Settings-opened tour | PASS | Trigger is now `#btn-explorer-menu` (`ts/app/bindings.ts:372`), with a visible-button fallback (`ts/ui/quickTourModal.ts:449-461`). Settings → Quick Tour → Esc → focus `btn-explorer-menu` (desktop + phone); in Cinema Mode `Q` → × → `btn-explorer-menu` |
| S3 | README pill text | PASS | `README.md:178` now describes the top-right × |
| N2 | Rail role | PASS | `role="group"` |
| N3 | Focus after Highlights × | **still open** (Nice-to-have) | `stopScreensaver` focuses `#btn-screensaver` (`ts/app/screensaver.ts:368`), but the `popstate` handler then calls `applyRoute` (`ts/app/bindings.ts:360`), which blurs the active element first (`ts/app/routing.ts:487-490`). Result after ×: `activeElement` = body on all three viewports. *Fix:* focus `#btn-screensaver` after `applyRoute` in the `popstate` handler when `wasScreensaver`. Not blocking |
| T18 | rAF | BLOCKED (rig-throttled rAF) | Unchanged: needs a real-GPU sample (manual step in "Blocked" above) |
| Smoke | Regression | PASS | 49/49 |

**Re-check verdict: PASS** (blocked: T18 rig-throttled rAF; Nice-to-have N3 still open and not blocking). The `DESIGN.md` row added in `fbdc2cd` says N3 was "fixed and verified", but it is not: see the corrected row below.

| `/check-feature plans/features/shipped/quick-tour http://localhost:8124` | PASS | 2026-12-20 | Reviewed c2765f6, fixes verified at 91265b1 (Claude :8124); report: plans/code_reviews/20261220_quick-tour_feature_check/report.md; deferred: N3 (focus after Highlights ×), N1, N4; blocked: T18 (rig-throttled rAF) |

**T18 accepted manually (2026-12-20):** Vijay checked the tour on a real GPU: *"yes i checked it. my experience seems pretty smooth"*. The headless rig was slow because it renders on SwiftShader (a software GPU), and the built-in pane was hidden, which throttles rAF. That is a test-rig limit, not an app defect.

| `/check-feature plans/features/shipped/quick-tour http://localhost:8124` | PASS (Vijay accepted: T18) | 2026-12-20 | Reviewed c2765f6, fixes verified at 91265b1 (Claude :8124); report: plans/code_reviews/20261220_quick-tour_feature_check/report.md; deferred: N3 (focus after Highlights ×), N1, N4 |
