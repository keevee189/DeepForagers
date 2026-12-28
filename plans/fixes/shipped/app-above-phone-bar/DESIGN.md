# Fix Spec: The app ends above the phone's own bar (`app-above-phone-bar`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-25 | Vijay: *"Spec approved"* |
| 2a — Build & Polish | Complete | 2026-12-28 | Initial fix `72d6116`, reverted in `2bd16d1` (`/check-daily`), re-applied (`4a47942`) and follow-up fix `bc7285e5` |
| 2b — Checkpoint & Review | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Merged into `20261228-feature` via `20261228-app-above-phone-bar` |
| Archived | Archived | 2026-12-28 | `plans/fixes/shipped/app-above-phone-bar/` |

- **Track:** `Both`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md) §2, [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md)
- **Source:** Vijay's phone, 2026-12-25, after `phone-fixes` was merged; corrects its §2
- **Player impact:** looks wrong · on opening · stays · some players
- **Build after:** `mobile-panels` (both change `styles/01-base-shell.css`)

![Left: the timeline runs through the text of the story panel. Middle and right: the app ends above the bar, white in light mode, black in dark mode](shots/app-above-phone-bar-phone.webp)
*Left: Vijay's phone, Chrome · Gannet story, Story Panel on · always · `a4c1736` · 2026-12-25. Middle and right: the trial at `432×842` with a bar of 36 px, the phone in light and in dark mode (the black is coloured in by hand here; the trial's own looks the same).*

## 1. Problem & Root Cause
Android has a bar of its own at the bottom of the screen. Vijay asked that the app find the real bottom and draw only that far. `phone-fixes` §2 took the bottom of the *viewport* instead, and on his phone that includes Android's bar. So the ocean is still drawn under the bar, and only single controls were to move up.

One was missed: the timeline moved up (`styles/01-base-shell.css:148`), but the phone rule `styles/08-voice-landscape.css:882` still holds the story panel at 10 px and wins over the two rules that were changed (`styles/04-story-dock-modals.css:6`, `styles/06-field-guide-responsive.css:476`). The timeline now crosses the panel.

**Why no test saw it:** a test browser has no such bar, so the reported height is 0. With 36 px simulated, the bug shows at once: panel 736–832, timeline 801–806 at `432×842`.

**How tall is the bar?** It differs by phone and setting, and the browser reports it as `env(safe-area-inset-bottom)`. On Vijay's phone it is about 36–38 px, estimated from the pictures. So no fixed number anywhere.

## 2. Proposed Fix & Files Touched
Tried in a throwaway copy on 2026-12-25, on nine screens, with a simulated bar.

1. **The app ends above the bar** (`styles/01-base-shell.css`). One variable, `--sys-bar: env(safe-area-inset-bottom, 0px)`. `#app` gets `inset: 0 0 var(--sys-bar) 0` and `contain: layout`. The second part makes `#app` the frame for every `position: fixed` element inside it, so timeline, Kame, chat, pop-ups and toasts all follow. The canvas and `--app-h` are measured from `#app` already.
2. **The single corrections come out:** every other `env(safe-area-inset-bottom)` in `styles/01`, `04`, `06` and `08` (9 lines) goes back to its plain distance. Otherwise things move up twice.
3. **The strip has the phone's colour:** a plain area below the app, white when the phone is in light mode and black in dark mode (`prefers-color-scheme`). It changes with the phone at once. The page background stays dark, so nothing flashes white while loading.
4. **Windows that lie above the page** (`<dialog>` and `popover`: end card, settings, shortcuts) do not follow `#app`. They keep `--sys-bar` free themselves. In the trial the end card on sideways phones was the only one that reached into the strip.
5. **Places in the code that use the screen height for a position** use the height of `#app`: `ts/ui/controllers/hudLayout.ts:51` (space for the story panel), `ts/ui/chatHistoryUi.ts:13` (fact card), `ts/ui/hudPanels.ts:422`. Questions of the kind "is this a sideways phone?" keep the screen height, so that they agree with the media queries.
6. **The rest of the fixed heights:** `vh` and `dvh` limits that are left in `styles/01`, `04`, `06`, `07`, `08` and `09` use `--app-h`, where the element could reach the strip.
7. **What the phone reports:** with `?test=true`, `#app` gets `data-sys-bar` (px), and the height shows as a small line of text on the screen, for the check on the real phone.

**Phones, tablets and desktop:** nothing asks which layout is shown; only the reported height counts. A desktop browser reports 0, so there is no strip and nothing moves.

**Not part of this:** bars or camera holes at the left and right of sideways phones. A phone that draws the app under its bar but reports 0 can't be helped here; point 7 would show it.

## Must-run tests
- `tests/app-height.test.ts`: `safe-area-inset-bottom` appears once in `styles/`, in `--sys-bar`; `#app` ends at `--sys-bar`. Fails today.
- `tests/ui/phoneViewContract.ts`, with a simulated bar (CDP `Emulation.setSafeAreaInsetsOverride`) of 24, 36 and 48 px, phone `390×844` and sideways `844×390`, Gannet story, Story Panel on where it exists: canvas, panel, Kame and timeline end above the strip, and the panel ends above the timeline. Fails today.
- Tablet, upright `768×1024` and sideways `1024×768`, a bar of 24 and 48 px, Gannet story and Atlas: the same. Sideways a tablet has the desktop layout, and the bar is still there.
- Same sizes, bar of 36 px: the strip is one plain colour (count the colours in the picture) on the Atlas, a story, chat, a fact card, Field Guide, passport, quiz, settings, shortcuts and the end card. White in light mode, black in dark mode, and it changes while the app is open.
- Bar of 0 px, `390×844`, `844×390` and `1280×800`: everything is where it was before the fix.
- `390×844`, bar 0 → 36 → 0 during a story: the app follows, and the story does not restart or change its chapter.
- `390×844`, bar of 36 px: tapping an animal still opens its own fact card.
- **Vijay's phone,** in Chrome and from the home screen, `/?episode=gannet_plunge_dive&test=true`, Story Panel on: note the height shown; the panel is whole, the timeline is below it, and the strip has the phone's colour in both modes.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** N/A, no setting or link changes.
- [x] **Idempotency & Re-Entry:** a new bar height never restarts a story or changes its chapter.
- [x] **History & Focus Hygiene:** N/A, nothing opens or closes.
- [x] **Panel-Swap Consistency:** panel, chat and Kame keep their distances to the app's lower edge.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable invariants:** label clearance is measured from the app's lower edge. `canvas-callouts-spec.md` §2 and `episode-platform-and-ux-spec.md` get one line: "the screen" means `#app`, which ends above the phone's bar. Update `AGENTS.md` and `DESIGN_TEMPLATE.md` only if `tests/standards-sync.test.ts` asks for it. `REQUIREMENTS.md`: one line.
- [x] **Factual claims & telemetry:** N/A, no science text changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-28 | 853/853 unit tests pass (`tests/app-height.test.ts` 3/3) |
| Live browser check, with a simulated bar | PASS | 2026-12-28 | `844×390` bar 36 px (light & dark): Shortcuts, Settings, and End card (`show()` & `showModal()`) all 1 plain color (`255,255,255` / `0,0,0`); server `:44683` |
| Real phone, by Vijay | Pending | | `/?episode=gannet_plunge_dive&test=true`, Story Panel on |
| Local checkpoint commit (`fix(app-above-phone-bar): implemented`) | Complete | 2026-12-28 | `72d6116`, follow-up `bc7285e5` |
| `/check-code 20261225 plans/fixes/app-above-phone-bar` | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Merged into `20261228-feature` via `20261228-app-above-phone-bar` |
| `/check-ui plans/fixes/app-above-phone-bar 20261225 <url>` | PASS (2026-12-28, plans/code_reviews/20261228_fixes_check/report.md) | 2026-12-28 | Merged into `20261228-feature` via `20261228-app-above-phone-bar` |

## Decision Log
- 2026-12-25 · The whole app ends above Android's bar · rejected: moving only the story panel up (the ocean would stay under the bar, and the next new control could be missed again) · Vijay: *"i specifically asked for the bottom to be found and the rendering to only go that far"*
- 2026-12-25 · No fixed height; the phone reports it, and a test page shows it · Vijay asked: *"do we know how tall the android bar is? and for different phones?"*
- 2026-12-25 · The strip follows the phone's light or dark mode · rejected: always dark · Vijay: *"we can make that bar color based on the system theme of the phone. dark or light"*
- 2026-12-25 · Spec approved, tablets included, desktop unchanged · Vijay: *"Spec approved"*
