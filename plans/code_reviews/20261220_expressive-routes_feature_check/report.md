# /check-feature — Expressive Routes & Share Episode (`expressive-routes`)

- **Spec:** `plans/features/shipped/expressive-routes/DESIGN.md`
- **Reviewed:** `c2765f6` on `20261220` · live URL `http://localhost:8124` (Claude's server) · 2026-12-20
- **Reviewer:** Claude Code (check-feature, interactive gate approved by Vijay: *"go"*)
- **Rig:** built-in browser (pane hidden, so it was used for static URL and flag checks only) + Playwright headless Chromium (`--autoplay-policy=document-user-activation-required` for the pill). Viewports `1280×800` and `390×844`.

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Full flag deep links (diver + episode) | R1, R5, R6 | PASS | `?diver=whale&xray=1&hud=0&commentary=0&audio=0&speed=1.5&chapter=3` → X-Ray On, `#app.cinema-mode`, settings `{"speed":1.5,"sound":false,"narrator":false,"xray":true}`; `?episode=brinicle&…&commentary=1&audio=0&speed=2&chapter=2` → narrator on and sound off at the same time (independent) |
| T2 | Invalid flags | R1 | PASS | `hud=yes&audio=2&speed=3&xray=maybe&chapter=9&commentary=` → defaults, nothing persisted (`localStorage` null), URL canonicalised to `?diver=whale&test=true`, 0 errors |
| T3 | Persistence on reload | R2, R3, R4 | PASS | Reload of `?episode=brinicle&test=true` after flagged load keeps xray off / speed 2 / audio off; `hud=0` not restored (`cinema:false`) |
| T4 | Live `replaceState` on every toggle | R7, R8 | PASS | X → `xray=0`, N → `commentary=0`, M → `audio=0`, `3` → `chapter=3`, H → `hud=0`, Esc → `hud` dropped, speed seg `0.5` → `speed=0.5`; natural phase advance wrote `chapter=3` (Playwright); `history.length` 5 → 5; `test=true` kept throughout |
| T5 | `Esc` / Atlas exit of `hud=0` | R4 | PASS | `?diver=whale&hud=0` + Esc → `cinema:false`, URL drops `hud`; fresh re-entry without flag → no Cinema Mode |
| T6 | No restart on toggles / popstate | R9 | PASS | Active step stays `1` across x/n/m/2/h/Esc toggles and a same-experience `popstate`; `history.length` unchanged by toggles |
| T7 | Share Episode | R10 | PASS (Should-Fix S1, S2) | Menu order Field Guide → Ocean Passport → **Share Episode** → Settings (`shots/R10-menu-*.png`); clipboard = `…?diver=whale&chapter=1&xray=1&hud=1&commentary=1&audio=1&speed=1` (6 explicit flags, no `test=true`); toast "Link copied!" at `[1153,64]` below menu button `[1226,19,38,38]`, clear of zone pill `[733,22,267,32]` (`shots/R10-toast-desktop.png`); focus → `btn-explorer-menu`; phone `navigator.share` stub got the 6-flag URL, AbortError silent, focus returned. **Denied clipboard path: focus lost (`activeElement` = body)** → S1 |
| T8 | Autoplay-unlock pill | R11 | PASS | Blocked-autoplay Chromium, both viewports: `audio=1&commentary=1` → "Tap screen for narration & ocean sounds"; `commentary=1` → "…episode narration"; `audio=1` → "…ocean sounds"; none / `commentary=0&audio=0` → hidden; `commentary=1&speed=2` → hidden, `audio=1&commentary=1` at 2× → "ocean sounds" only; visible in `hud=0` (`shots/R11-pill-cinema-*.png`); first tap dismisses. Pill-vs-modal stacking not walkable (opening any modal is itself the unlocking gesture) → traced C5 |
| C1 | Parse / serialize / `isSameRouteExperience` + tests | R1, R7, R9, R12 | PASS | `ts/routing.ts:129-145` parse helpers; `:209-228` compact vs explicit; `:271-281` ignores all flags; `tests/routing.test.ts:246` asserts compact + explicit + invalid |
| C2 | Flag apply & persistence | R2–R6 | PASS | `ts/app/routing.ts:505-527` applies only non-null flags with `persist: true`, xray persisted via `persistUserSettings`; hud via `setCinemaMode` only (session); `resetToLandingState` drops Cinema Mode `:147-149` |
| C3 | `syncLiveRouteUrl` call sites | R7, R8 | PASS | Guard skips while applying route / reel / landing `ts/app/routing.ts:459-470`; wired from settings `ts/app/settings.ts:190,204,235,271`, X button `ts/app/bindings.ts:255`, `ts/app.ts:1099,1492`; QA params re-appended `:443-450` |
| C4 | Share handler | R10 | PASS (Should-Fix S1, S2) | Snapshot from live state `ts/app/routing.ts:259-268`; share → AbortError silent → clipboard → `execCommand` fallback `:360-417`. Fallback steals focus (`:370`), and a double failure gives no feedback (`:390-393`) |
| C5 | Pill logic & listeners | R11 | PASS | Shown only for explicit `true` and `audio.isLocked()` `ts/app/routing.ts:528-533`; commentary suppressed at `≥ 2×`; pill `z-index: 35`, below modal layers; global `pointerdown`/key unlock `ts/app/bindings.ts:532-537` (mute-click edge already carded: `autoplay-unlock-skip-mute-click`) |
| C10 | Undeclared footprint files | Drift | PASS | `ts/audio.ts` `isLocked()` (+5), `ts/icons.ts` share/volume icons, `ts/app/screensaver.ts`, `ts/ui/controllers/domRefs.ts`, `tests/ui/smoke.ui.ts` — all in service of the spec; spec "Files Touched" should list them (P1) |
| C11 | Docs | R12 | PASS | `README.md:176` documents the 6 flags, Share Episode, persistence, `hud=0` session-only and the pill; `REQUIREMENTS.md` updated |
| C12 | Standards / `rules/skills` | Standards | PASS | No canvas, narration-timeline or soundscape changes; Track B N/A holds |
| Base | `npm run typecheck && npm run build && npm test` | Baseline | PASS | 576 / 576 |
| Smoke | `npm run test:ui` | Baseline | PASS | 49 / 49 (includes autoplay pill + share contract `tests/ui/smoke.ui.ts:1540-1590`) |

## Verdict: **PASS**

Zero Must-Fix and no blocked core items. Two Should-Fix items below.

## Brief
- Acceptance scenes: whale (Hero Diver) and brinicle (episode) dives, Atlas landing, Explorer menu. `1280×800` + `390×844`.
- Post-spec decisions `(chat)`: 2026-12-20 Spec Patch (persist explicit flags, `hud` session-only, keep `true`/`false` parsing, keep QA params) and Phase 2a Polish (`speed` flag, toast placement). Both are built as agreed.
- Known gaps (not reported): `autoplay-unlock-skip-mute-click`, `expressive-routes-6flag-comments`, `settings-popover-locator-visibility`.

## Footprint
- Feature commits `bf419d6`, `7067b5c`, `7d8c0cc`: 16 code/doc files; `DESIGN.md` named 10.
- Later commits touching the footprint: the quick-tour commits (`b7ddc90`…`c2765f6`) touched shared `index.html`, `styles.css`, `ts/app.ts`, `ts/app/bindings.ts`, `domCache.ts`, `settings.ts`, `screensaver.ts`. **Harmless**: T1–T8 were walked at the tip `c2765f6`, after those commits.

## Requirement trace

| R# | Requirement | Status | Evidence |
| :--- | :--- | :--- | :--- |
| R1 | Flag parsing, invalid → null | built | `ts/routing.ts:129-145`; T1, T2 |
| R2 | Omitted keeps saved | built | `ts/app/routing.ts:505-527`; T3 |
| R3 | Explicit audio/commentary/xray/speed persist | built | T1 `localStorage`; T3 |
| R4 | `hud=0` session-only, Esc / Atlas exit | built | T3, T5; `ts/app/routing.ts:147-149` |
| R5 | Commentary ⟂ audio | built | T1 brinicle |
| R6 | `chapter=1..4` | built | T1 (`chapter=2`, `chapter=3`) |
| R7 | Compact live `replaceState`, no history spam | built | T4 |
| R8 | QA params kept; skipped during reel | built | T4; `ts/app/routing.ts:459-470` |
| R9 | No restart | built | T6 |
| R10 | Share Episode | built (Should-Fix S1, S2) | T7, C4 |
| R11 | Autoplay pill | built | T8, C5 |
| R12 | Tests & docs | built | C1, C11 |

## Findings

### Must-Fix
none

### Should-Fix
- **S1 — Share Episode loses focus on the clipboard fallback path.** `ts/app/routing.ts:370`: `copyTextFallback` calls `ta.select()` on a temporary textarea, which takes focus. Removing it leaves focus on `<body>`, so the spec's "returns focus to `#btn-explorer-menu`" fails. *Repro:* `1280×800`, `navigator.clipboard.writeText` rejected (Safari without permission, HTTP, or iframe) → Explorer menu → Share Episode → `document.activeElement` is `body` (`shots/R10-denied-desktop.png`). Expected per R10 / DESIGN §2.E.4: focus on `#btn-explorer-menu`. *Fix:* remember `document.activeElement` before the fallback and refocus `#btn-explorer-menu` after `removeChild`, or call `closeExplorerMenu()` (which restores focus) after the copy settles. *Escaped:* `check-ui` (walked only the granted-clipboard path) and smoke (`tests/ui/smoke.ui.ts:1561` grants clipboard).
- **S2 — Silent failure when both copy paths fail.** `ts/app/routing.ts:390-393`: when `writeText` rejects and `execCommand('copy')` returns false, no toast or fallback appears, and the menu has already closed, so the tap seems to do nothing. *Fix:* show "Couldn't copy, link is in the address bar" (the compact URL is already live there), or select a read-only input holding the URL. *Escaped:* `check-code`.

### Nice-to-have
- After a same-experience `popstate`, the address bar keeps the popped URL (for example `?diver=whale&xray=1`) instead of re-mirroring live state, until the next toggle. Rare in practice because the feature never pushes same-experience entries.

## Test candidates
- Smoke: Share Episode with `navigator.clipboard.writeText` stubbed to reject → assert `document.activeElement.id === 'btn-explorer-menu'` (S1).
- Unit: `copyShareUrl` with both paths failing → assert a non-empty failure toast (S2).

## Proposed spec corrections (for Vijay's approval)
- **P1** — §2 "Exact Files Likely Touched": add `ts/audio.ts` (`isLocked()`), `ts/icons.ts` (`share2` / `volume2`), `ts/ui/controllers/domRefs.ts`, `tests/ui/smoke.ui.ts`.
- **P2** — §2.A example text: say "compact URL omits values equal to the experience default (X-Ray defaults **on**, so the compact form emits `xray=0`)" in place of the `xray=1` example, which never appears in a compact URL.

## Review row
| `/check-feature plans/features/shipped/expressive-routes http://localhost:8124` | PASS | 2026-12-20 | Reviewed c2765f6 on 20261220 (Claude :8124); Must-Fix: 0; Should-Fix: share fallback focus loss, silent double copy failure; report: plans/code_reviews/20261220_expressive-routes_feature_check/report.md; deferred: none |

---

# Re-check — Should-Fix follow-ups at `91265b1` (fix commit `91265b1`)

Not required by the `PASS` verdict; run because the fixes landed. Clean tree on `20261220`; fresh build on Claude `:8124`; `npm test` 576/576, `npm run test:ui` 49/49.

| ID | Check | Status | Evidence |
| :--- | :--- | :--- | :--- |
| S1 | Focus after clipboard fallback | PASS | `writeText` rejected → `execCommand` fallback → toast "Link copied!", focus `btn-explorer-menu` (`ts/app/routing.ts:362-386`, `shots/RC-ER-S1.png`) |
| S2 | Both copy paths fail | PASS | `writeText` rejected + `execCommand` → false: toast "Couldn't copy — link is in the address bar" fades in (opacity 1 from ~450 ms to ~2.4 s), focus `btn-explorer-menu`; fits at 390 px (`[84,56,290,35]`) (`shots/RC-ER-toast-fail.png`, `shots/RC-ER-S2-phone.png`) |

Verdict unchanged: **PASS**.
