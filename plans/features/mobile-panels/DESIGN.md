# Feature Spec: Every desktop panel has a mobile panel (`mobile-panels`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Feature Spec | Implementation Ready | 2026-12-25 | Vijay: *"spec approved."* |
| **Build order check** | Pending | | Before 2a: `phone-fixes` must be archived. See below |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`feat(mobile-panels): implemented`): |
| Archived | Pending | | |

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
| Hammerhead | side card, view from above | neither | small panel; the view from above stays off phones (Q2) |
| Orca wave | left card, wave card | sideways: wave card; upright: neither (it needs 720 px) | small panel; the wave card stays off upright phones (Q2) |
| Barreleye | left card, lens view | lens view only | small panel |
| Blue whale, Whale fall, Bubble net, Thresher, Brinicle, Brine pool, Hydrothermal | left card | none | small panel |

| Dive | Desktop panel | On the phone today | To do (Q1) |
| :--- | :--- | :--- | :--- |
| All 8 | vitals panel | upright: O₂ and heart rate in the top bar; sideways: nothing | sideways: small panel with O₂ and heart rate |
| Bluefin tuna | engine card | left out while X-Ray is on, because the labels say the same (`bluefinEngineCardRects()`, `ts/render/divers.ts:4012`) | small panel, since those labels lose their numbers |
| Emperor penguin | vitals panel with the new "Air coat" row | no place for the row | small panel with that row |

## 3. What the panels show
**New rows, on the desktop and the phone** (agreed by Vijay 2026-12-25)
| Where | Row |
| :--- | :--- |
| Blue whale | heart rate as a number, in the left card (measured: Goldbogen et al. 2019) |
| Hammerhead | heart in words, in the side card. No source found for the 44 and 18 bpm in its spec |
| Iguana | heart in words ("slow", "normal") and salt gland in words ("filling", "full", "empty" after the sneeze), in the body heat card |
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
5. **Screen readers** get the same words through `ts/ui/scenePanels.ts`, as for the other small panels.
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
- [ ] **Omitted vs. Explicit Inputs:** a panel the player opened or closed stays that way when the screen turns.
- [ ] **Idempotency & Re-Entry:** a replay or chapter jump keeps the story's progress; the panel starts small in a new story.
- [ ] **History & Focus Hygiene:** opening a panel adds no history entry; focus does not stay on a hidden button.
- [ ] **Panel-Swap Consistency:** the small and the full hammerhead panel share the same right edge and top.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Standards:** panels are exclusions for labels and badges, and keep clear of the top bar, story panel and Kame.
- [ ] **Factual claims:** blue whale heart rate and the penguin's "2×" checked against a source; heart and salt gland in words where no source exists.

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

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 7. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800`, `390×844`, `844×390`) | | | |
| Local checkpoint commit (`feat(mobile-panels): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/features/mobile-panels` | | | |
| `/check-ui plans/features/mobile-panels <base-branch> <url>` | | | |
