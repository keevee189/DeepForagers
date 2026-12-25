# Feature Spec: Every desktop panel has a mobile panel (`mobile-panels`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Feature Spec | Implementation Ready | 2026-12-25 | Vijay: *"spec approved."* |
| **Build order check** | PASS | 2026-12-25 | `plans/fixes/shipped/phone-fixes/DESIGN.md` present |
| 2a — Build & Polish | Done | 2026-12-25 | Trigger: *"yes please , log in first and then /build"* |
| 2b — Checkpoint & Review | PASS | 2026-12-25 | Commit (`feat(mobile-panels): implemented`): `299fbf0`; built by Gemini Neon (medium) |
| Archived | Implemented | 2026-12-25 | Vijay: *"yes please"* |

> **Build order: 1 `phone-fixes` → 2 `mobile-panels` → 3 `text-labels` (this is 2).** Before the first code change, run this on the build branch:
> ```bash
> test -f plans/fixes/shipped/phone-fixes/DESIGN.md && echo OK || echo "STOP: phone-fixes is not archived yet"
> ```
> If it prints `STOP`, do not build, also after "Start implementation": tell Vijay which spec is missing. Only Vijay can change the order, and that goes into the Decision Log. If it prints `OK`, set the row above to `PASS` with the date.

- **Track:** Both
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md) (cards as exclusions), [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md)
- **Order:** after `phone-fixes` (its §7 gives the migration story its panel), before [`text-labels`](../text-labels/DESIGN.md) (which removes the labels that repeat these values)
- **Source:** Vijay, 2026-12-25: "for every episode, which desktop panel should have a corresponding mobile panel"

## 1. Problem
`text-labels` removes the labels whose text keeps changing, because a panel shows the same value. On phones 10 stories have no such panel: the left card and the vitals panel are not shown, and the hammerhead's side card is left out below 540 px (`hammerheadTelemetryCardRect()`, `ts/render/episodesShared.ts:666`). Checked 2026-12-25 at `390×844` and `844×390`, and in the code for all 24 stories and 8 dives.

## 2. Every panel
| Story | Desktop panel | On the phone today | To do |
| :--- | :--- | :--- | :--- |
| Gannet, Cuttlefish, Mantis shrimp, Electric ray, Iguana, Swordfish, Octopus, Humboldt, Larvacean, Coral, Dolphins | side card | small panel, a tap opens it | nothing (Iguana: new rows, §3) |
| Sailfish | hunt card, view from above | small panel, and the view from above | nothing |
| Manta | telemetry card, filter close-up | its own small panels | nothing |
| Migration | left card | none | in `phone-fixes` §7 |
| Hammerhead | side card, view from above | neither | small panel (upright: tap opens full card; sideways: small panel with X-Ray on); the view from above stays off phones (Q2) |
| Orca wave | left card, wave card | sideways: wave card; upright: top bar already shows Pass/Crest/Floe % | sideways only: `Ice floe %` small panel (with X-Ray on); upright skips duplicate panel; wave card stays off upright phones (Q2) |
| Barreleye | left card, lens view | lens view only | small panel |
| Blue whale, Whale fall, Bubble net, Thresher, Brinicle, Brine pool, Hydrothermal | left card | none | small panel |

| Dive | Desktop panel | On the phone today | To do (Q1) |
| :--- | :--- | :--- | :--- |
| All 8 | vitals panel | upright: O₂ and heart rate in the top bar; sideways: nothing | sideways: small panel with O₂ and heart rate, always shown during a dive (X-Ray on or off) |
| Bluefin tuna | engine card | left out while X-Ray is on, because the labels say the same (`bluefinEngineCardRects()`, `ts/render/divers.ts:4012`) | upright: 2-row small panel (`Heart` + `2nd Dorsal`) always shown, tap opens full 4-row Engine card; sideways: one combined 3-row panel (`O₂`, `Heart`, `2nd Dorsal`) |
| Emperor penguin | vitals panel with the new "Air coat" row | no place for the row | upright: 1-row `Air coat` panel (`sealed` / `2× boost`); sideways: one combined 3-row panel (`O₂`, `Heart`, `Air coat`). `2× boost` source checked: Davenport et al. (2011) in `plans/episodes/shipped/diver-b-emperor-penguin/DESIGN.md` |

## 3. What the panels show
**New rows, on the desktop and the phone** (agreed by Vijay 2026-12-25)
| Where | Row |
| :--- | :--- |
| Blue whale | heart rate as a number, in the left card (measured: Goldbogen et al. 2019) |
| Hammerhead | heart in words, in the side card. No source found for the 44 and 18 bpm in its spec |
| Iguana | heart in words ("slow", "normal") and salt gland in words ("filling", "full", "empty" after the sneeze), in the body heat card (upright collapsed small card stays `Body` + `Water`) |
| Emperor penguin | "Air coat: sealed", then "2× boost" in the escape, in the vitals panel. Check the source for "2×" before it ships |

**The 10 new small panels.** The data is the desktop panel's (agreed by Vijay 2026-12-25); the choice of rows is Claude's. At most two rows.
| Story | Rows | From |
| :--- | :--- | :--- |
| Hammerhead | Heart (in words) · Core °C | new row, `coreTempC` |
| Blue whale | Heart bpm · Speed m/s | new row, `speedMps` |
| Whale fall | week, month or year | `timeLapseLabel` |
| Bubble net | Bubbles, "…× bigger" | `boyleExpansionFactor` |
| Orca wave | Ice floe % | `floeRemainingPct` |
| Thresher | Tail speed km/h | `tipSpeedKmh` |
| Barreleye | Eyes, in degrees | `eyePitchDeg` |
| Brinicle | Brine °C · Salt PSU | `brineTempC`, `brineSalinityPsu` |
| Brine pool | Salt PSU | `brineSalinityPsu` |
| Hydrothermal | Vent °C | `orificeTempC` |

## 4. Proposed solution & files touched
1. **Same small panel as the others:** `drawSmallCard()` and `smallSideCard()` in `ts/render/sideCards.ts`, at the top right, at `UPRIGHT_PHONE_PANEL_TOP_PX`. Its size does not change while it shows.
2. **Only the hammerhead's opens with a tap,** because only it has a full card to open. The other nine have nothing more to show, so no corner mark and no button, as in `phone-fixes` §7.
3. **Sideways phones:** the stories' panels show only with X-Ray on, like the others today.
4. **Labels keep clear of them:** the new panels go into `shownCanvasExclusions()`. Barreleye's lens view sits at the top left on upright phones, so the two do not meet; check it.
5. **Screen readers** get the same words through `ts/ui/scenePanels.ts`: tappable panels (the 12 side-card stories, Manta, Hammerhead upright, Bluefin Tuna upright) use `<button>`, and non-tappable visible panels (the 9 left-card stories, Hammerhead sideways, Migration/DVM, Emperor Penguin, and all sideways dive panels) use a non-interactive `<div role="region" aria-label="…">`.
6. **New rows** in the left card and vitals panel (`ts/ui/controllers/hud.ts`, `index.html`), the hammerhead's side card (`ts/render/episodes/pelagicHunters/hammerheadBreathHold.ts`) and the body heat card (`ts/render/episodes/sensoryReef/iguanaColdDive.ts`).
7. **Rule for new stories** in `episode-platform-and-ux-spec.md`: a desktop panel comes with a mobile one. The same change updates `AGENTS.md`, `DESIGN_TEMPLATE.md` and active episode designs, as the Living Directory Rule asks.

Also touched: `ts/render/divers.ts` (tuna), the drawing code of the ten stories, `REQUIREMENTS.md`.

**Tests**
- `tests/side-cards-phone.test.ts`: every story kind has a mobile panel or is on a short list of exceptions with a reason. A new story without either fails.
- Same file: the rows of the ten panels carry the same values as the desktop panel.
- Badges and X-Ray labels do not cover a panel at `390×844` and `844×390`.
- Browser check of the ten stories and the dives in §2 at both phone sizes and `1280×800`.

## 5. Settled questions
Both settled 2026-12-25; Vijay wants to look at them again during the build, so show him these screens in the live polish.
- **Q1** The three dive gaps in §2 are part of this spec.
- **Q2** Two small drawings stay off phones, because they need more room: the hammerhead's view from above, and the orca's wave card on upright phones.

## 6. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs:** a panel the player opened or closed stays that way when the screen turns.
- [x] **Idempotency & Re-Entry:** a replay or chapter jump keeps the story's progress; the panel starts small in a new story (`diveSideCardOpen` resets to `false` in `ts/simEngine.ts`).
- [x] **History & Focus Hygiene:** opening a panel adds no history entry; focus blurs when a button hides.
- [x] **Panel-Swap Consistency:** the small and the full hammerhead (and bluefin tuna) panel share the same right edge and top.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Standards:** panels are exclusions for labels and badges, and keep clear of the top bar, story panel and Kame.
- [x] **Factual claims:** blue whale heart rate (`heartBpm`) and the penguin's `"2× boost"` (Davenport et al. 2011) checked; hammerhead heart and iguana heart/salt gland shown in words.

## Decision Log
| Date | Decision | Why / rejected |
| :--- | :--- | :--- |
| 2026-12-25 | New panel rows for blue whale, hammerhead, iguana and penguin | Vijay: "Sure. sounds good" |
| 2026-12-25 | A panel that only the desktop has is brought to the phone | Vijay: "if the desktop has a panel and the mobile has none, we can bring that one in as now we have more space in the mobile". Rejected: new cards for three stories only (Claude) |
| 2026-12-25 | A mobile panel for the 10 stories that lack one, with the desktop panel's data | Vijay: "create a mobile panel if it does not exist for these episodes for the corresponding desktop panel" |
| 2026-12-25 | Its own spec, built before `text-labels` | Vijay: "we can have it as the first task we execute before this one. so that all of this info would be available when we implement this" |
| 2026-12-25 | The three dive gaps belong here; two drawings stay off phones | Vijay: "yes. lets keep them and revise them when we build the spec" |
| 2026-12-25 | The build order is checked before the build starts | Vijay: "can you add the ordering in the spec.so that we have some check to make sure that they are built in order" |
| 2026-12-25 | Spec approved, together with `text-labels` | Vijay: "spec approved." |
| 2026-12-25 | Sideways dive vitals (`844×390`) stay visible always during a dive (X-Ray on or off) | `/grill-me` (Vijay chose recommended): top bar is hidden sideways and O₂/heart rate are core dive readouts |
| 2026-12-25 | Bluefin Tuna phones: upright 2-row small panel (`Heart` + `2nd Dorsal`) always shown, tap opens full 4-row Engine card; sideways one combined 3-row panel (`O₂`, `Heart`, `2nd Dorsal`) | `/grill-me` (Vijay chose recommended): avoids hiding info under X-Ray and avoids two colliding sideways cards |
| 2026-12-25 | Emperor Penguin phones: upright 1-row `Air coat` panel; sideways one combined 3-row panel (`O₂`, `Heart`, `Air coat`); `2× boost` source confirmed (Davenport et al. 2011) | Matches Bluefin Tuna single-panel pattern and satisfies §3 source check |
| 2026-12-25 | Orca Wave skips upright-phone small panel; shows `Ice floe %` small panel on sideways phones only (with X-Ray on) | `/grill-me` (Vijay chose recommended): upright `.mobile-telemetry-bar` already shows `Pass`, `Crest`, `Floe %` |
| 2026-12-25 | Hammerhead sideways shows 2-row small panel (`Heart` + `Core °C`, X-Ray on); upright keeps tap-to-open full card | `/grill-me` (Vijay chose recommended): leaves breathing room at `844×390` |
| 2026-12-25 | Marine Iguana upright collapsed small card stays 2 rows (`Body` + `Water`); `Heart` and `Salt gland` go in the opened full Body Heat card | `/grill-me` (Vijay chose recommended): secondary rows sit behind a tap like other stories |
| 2026-12-25 | Non-tappable panels use `<div role="region" aria-label="…">` in `ts/ui/scenePanels.ts` | Avoids announcing dead buttons to screen readers |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| `/check-feature M1` | New | `3636f69` | `tests/side-cards-phone.test.ts` (`[844, 390]`, `[740, 360]`) + Playwright `844×390`, `390×844` |
| `/check-feature M2` | New | `3636f69` | `brinePoolXrayCardRects()` unit test + Playwright `844×390`, `390×844`, `1280×800` |
| `/check-feature M3` | New | `3636f69` | `hydrothermalBadgeRect()` unit test + Playwright `844×390`, `390×844` |
| `/check-feature M4` | New | `3636f69` | `npm test` 778/778 (`placeSpotlightBadge` & `layoutXrayOrganPills` non-overlap tests) |
| `/check-feature S1` | New | `3636f69` | `SHELL_CACHE` bumped to `deepforagers-shell-v176` in `ts/pwa.ts`; `npm test` 778/778 |
| `/check-feature S2` | New | `3636f69` | `formatPanelAriaLabel()` unit test in `tests/side-cards-phone.test.ts` |
| `/check-feature N1` | New | `3636f69` | Playwright `1280×800` Iguana Body Heat card in bundled `Nunito` |

## 7. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-25 | 775/775 passing (incl. expanded `tests/side-cards-phone.test.ts`); `npm run test:ui` 62/62 passing (`UI_SMOKE_SUMMARY` score 0) |
| Live browser check (`1280×800`, `390×844`, `844×390`) | PASS | 2026-12-25 | Antigravity `:8129` (Playwright headless Chromium): all 10 stories, Iguana, Bluefin Tuna (tap-to-open & `Esc`), Emperor Penguin (`Air coat`), Whale sideways (`xray=0`); 0 console/page errors |
| Local checkpoint commit (`feat(mobile-panels): implemented`) | PASS | 2026-12-25 | `299fbf0` (clean tree before review) |
| `/check-code 20261225 plans/features/mobile-panels` | PASS | 2026-12-25 | Reviewed 299fbf0; Must-Fix: 0; fixed: none; listed: none (N1: optional Bluefin expanded width 144→156 px) |
| `/check-ui plans/features/mobile-panels 20261225 http://localhost:8129` | PASS | 2026-12-25 | Reviewed 299fbf0 (Antigravity :8129); Must-Fix: 0; fixed: none; listed: none; blocked: T7 (rig-throttled rAF) |
| `/check-feature plans/features/mobile-panels http://localhost:8129` | PASS AFTER FIXES | 2026-12-25 | Reviewed ec5eb95 on 20261225-mobile-panels; Must-Fix: 4 (M1–M4); report: plans/code_reviews/20261225_mobile-panels_feature_check/report.md; deferred: none; blocked: T7 (rig-throttled rAF); awaiting sign-off |
| `/check-feature plans/features/mobile-panels http://localhost:8129` | PASS | 2026-12-25 | Reviewed ec5eb95, signed off at c507e78 (checked on :8124); report: plans/code_reviews/20261225_mobile-panels_feature_check/report.md; listed: none; blocked: T7 (rig-throttled rAF) |
