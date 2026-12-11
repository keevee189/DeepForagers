# Fix Spec: Ask Out Loud UI polish (`ask-out-loud-ui-polish`)

> **How to use:** Lives at `plans/fixes/ask-out-loud-ui-polish/DESIGN.md`. Do not modify production code until signed off (*"Fix spec approved"*). Archive to `plans/fixes/shipped/` after *"Verified, archive the fix"*.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-11 | Vijay: "ok. lets go for it :)" (Option: float mic above dock top-left edge on phone) |
| Implemented | Done | 2026-12-11 | Commit (`fix(ask-out-loud-ui-polish): implemented`): `6ccdb6a`; review fixes: `6b6970b` |
| Archived | Shipped | 2026-12-11 | Vijay: "verified. lets archive it :)" |

- **Track:** `Both` (A: mic/settings state; B: dock layout + ring visuals).
- **Governing standards:** [`rules/standards/`](../../rules/standards/) files covering live-HUD clearance and phone layout (builder lists the exact ones in Track B).
- **Feature this fixes:** [`plans/features/ask-out-loud/DESIGN.md`](../../features/ask-out-loud/DESIGN.md)
- **Base branch:** `20261211-1-ask-out-loud`.
- **Builder:** Antigravity (Vijay, Dec 11).
- **Source:** Claude's live walk on Vijay's 8123 server, Dec 11, headless Chrome + fake mic, Whale Fall, one real Gemini Live call. Screenshots: mobile = [`24`](./shots/24-mobile-390x844-unlocked.png), [`25`](./shots/25-mobile-390x844-dock-without-mic-for-comparison.png); answering overlap = [`10`](./shots/10-state-answering_q.png).

## 1. Problem & Root Cause
Everything else in the walk matched the spec (gate 0, adult math + 18+ consent, hold → think → answer → resume with story clock frozen, Screensaver hides mic, Story Log "Your voice questions", no console errors). Four deviations:

1. **Phone dock grows (Must-Fix).** Spec §1 step 1: the mic "never adds vertical dock height". At 390×844 the mic is a compact 46 px with no label, but its column narrows the story text to ~225 px, so the dock wraps to **355 px vs 258 px** without the mic (+97 px, +38%).
2. **Limit-reached ring invisible (Should-Fix).** Spec: the ring glows red at 100% (e.g. 4/4). The red arc glow (`styles.css:7332`) is washed out by the disabled button's `opacity: 0.45` + `filter: grayscale(0.85)` applied to the whole button (`styles.css:7296`).
3. **"Tap to stop" overlaps the speaker ring on desktop (Should-Fix).** In the answering state the label sits on the bottom of the wave ring. The 11 px gap from db45a32 only fixed the idle ring.
4. **Misleading `V` badge in Settings (Should-Fix).** The "Voice Questions (Adult Setup)" row shows a `V` key badge, but `V` holds the mic in a dive and starts the Screensaver on the Atlas; it never toggles this setting.

Also noted (no change proposed, for Vijay): the spoken answer ran ~24 s vs the spec's ~15–20 s. Could be tightened in the system prompt later.

## 2. Proposed Fix & Files Touched
1. **Phone dock:** at `max-width: 768px`, take the mic out of the text's flow so text keeps full width: e.g. position the 46 px mic absolutely in the dock's left padding/corner (or overlay it on the dock edge) and reserve only horizontal padding that doesn't cause extra wrapping. Target: dock height with mic ≤ height without mic + 0 px at 390×844 and 375×812 in all three Story Dock states. Files: `styles.css` (dock + mic mobile block), `index.html`/dock markup only if a wrapper is needed.
2. **Ring at limit:** move the disabled dimming from the button to its inner icon/label (or exclude the ring layer), so the red ring stays full-strength and glows at 100%. Keep the disabled affordance (cursor, aria-disabled, greyed icon). Files: `styles.css` ~7290–7340.
3. **"Tap to stop":** in the answering state, offset the label below the ring's maximum wave radius (same rule as the idle fix in db45a32, applied to the answering state's larger ring). Files: `styles.css`.
4. **Settings badge:** remove the `V` badge from the Voice Questions settings row (keep `V` documented where it actually applies, e.g. the mic tooltip "Hold V"). Files: settings markup/controller (`index.html` or `ts/ui/controllers.ts`, builder confirms).

**Not in scope:** answer length/system prompt, untested paths (permission denied, offline, early stop, 20 s cap: code-reviewed only at `liveVoiceClient.ts:219-260`).

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs:** removing the badge doesn't change the stored unlock/limit in `localStorage`.
- [x] **Idempotency & Re-Entry:** limit-reached state survives chapter jump / re-entering the episode exactly as before.
- [x] **History & Focus Hygiene:** disabled mic keeps `aria-disabled` and focus behaviour unchanged.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable standards:** phone layout and HUD clearance standards checked for the dock at 390×844 and 375×812; mic doesn't cover story text or the phase stepper.
- [x] **Factual claims:** N/A — no copy or numbers change.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (`441/441`, `64` suites) | 2026-12-11 | 0 failed, 0 skipped |
| Live browser check (`1280×800` & `390×844`): dock height with/without mic equal; 4/4 ring visibly red; "Tap to stop" clear of ring; no `V` badge in Settings | PASS (dock height +0 px at 390×844 & 375×812; no `V` badge; `styles.css?v=62` rules verified) | 2026-12-11 | Sandbox lacked `page.evaluate` / mic for live `.is-exhausted`/`.is-answering` class injection |
| Local checkpoint commit (`fix(ask-out-loud-ui-polish): implemented`) | `6ccdb6a` | 2026-12-11 | Clean checkpoint before Phase 2b reviews |
| `/check-code 8238981` | PASS | 2026-12-11 | Reviewed `6ccdb6a`, fixes verified at `6b6970b`; deferred: none |
| `/check-ui plans/fixes/ask-out-loud-ui-polish 8238981 http://localhost:8123/` | PASS WITH ENVIRONMENT GAPS | 2026-12-11 | Reviewed `6ccdb6a` (built from `6ccdb6a`); Must-Fix: 0; deferred: Items 2 & 3 (mic/Gemini Live unavailable in headless webview) and rAF 60 Hz sample (no `page.evaluate` in `webview_browser`) |

## 5. Open Questions
1. Phone: should the mic sit in the dock's left corner (overlay) or float just above the dock edge? Default: left corner overlay inside existing padding.
