# Fix Spec: Atlas card (map and Depth view) is too big on phones and hides its start button (`map-card-button-cut-off-phone`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-24 | Vijay: *"lets spec this as a bug with known solution and something that is ready. once the other bug is squashed, we will run the implementation right here"* |
| 2a — Build & Polish | Done | 2026-12-24 | Vijay: *"Start implementation"*, after `depth-view-preview` was merged |
| 2b — Checkpoint & Review | PASS | 2026-12-24 | Commit (`fix(map-card-button-cut-off-phone): implemented`): `1958a41`; built by Opus 5.6 |
| Archived | Implemented | 2026-12-24 | Covered by *"Start implementation"* (a fix) |

- **Track:** `Track A — UI / Routing / State`
- **Source:** Vijay, 2026-12-24, on a Pixel 10 Pro XL
- **Player impact:** blocked · using a feature · stays · some players
- **Build after:** `depth-view-preview`. It changes `ts/ui/controllers/expeditionAtlas.ts` and `ts/ui/depthColumn.ts`, which use the same card.

![The Coral Spawning card ends below its description; the Watch Story button is missing](shots/map-card-button-cut-off-phone-phone.webp)
*412×915 · Atlas, Indo-Pacific & Australia, tap Coral Spawning · as long as the card is open · `c32d5f5` · 2026-12-24*

## 1. Problem & Root Cause
On phones the start button (`Watch Story →`, `Launch Dive →`) of many map cards is partly or fully cut off.

The map is about 298 px high on a phone. `.atlas-preview-card` (`styles/07-atlas.css`) may be at most the map's height minus 24 px, so 274 px, but long cards need up to 308 px. Nothing scrolls, and the rest is clipped at the bottom, where the button is.

Measured 2026-12-24 in the `Atlas` map with all 32 cards, touch:

| Screen | Cards with a cut-off button |
| :--- | :--- |
| 412×915, 390×844 | 12 |
| 360×740 | 17 |
| 667×375, 568×320 | 12 |
| 844×390 | 0 |

The card is also too big: at `412×915` it covers 78 % of the map on average, and the tapped pin itself for 31 of 32 cards.

In the `Depth` view no button is cut off on phones: the column is about 618 px high there (358 px at `844×390`). An earlier version of this spec said otherwise; that measurement had not really opened the view. The card is too big there as well: at `412×915` it covers 9.9 other icons on average.

A second tap on the pin also starts the story, but nothing on the screen says so.

## 2. Proposed Fix & Files Touched
Mock-up: [`preview.html`](preview.html) (scroll the cards), [picture](mockup.webp).

**On phones** (up to 640 px wide, or sideways and up to 500 px high: the `isCompactCanvas()` rule), in the `Atlas` map and the `Depth` view:
1. **The button floats** at the bottom right of the card, always fully visible. It is outside the scrolling part.
2. **Everything else scrolls** underneath: badge, coordinates, title, place, description, and the small line (`4 Chapters • …`), which becomes the last line. At the end of the scroll the last line is at least 12 px above the button.
3. **A fade** at the bottom of the card, behind the button, hides text before it reaches the button and shows that there is more. It goes away at the end of the scroll, and a card that fits has none.
4. **The card is 240 px wide and at most 200 px high** (320 and 274 today), with slightly tighter spacing and a 15 px title. The description keeps its text size.
5. A newly opened card starts at the top.

**Card sizes in the `Atlas` map**

| Screen | Width | Height | Why |
| :--- | :--- | :--- | :--- |
| Phones | **240 px** | at most **200 px** | below 240 px, long titles need 4 lines instead of 3; at 200 px about 2 lines of the description show at once |
| Tablets: not a phone, map narrower than 1000 px (`DEPTH_TABLET_WIDTH_PX`) | **280 px** | as today | same width as in the `Depth` view; no button is cut off at any tested size, but at 240 and 260 px some are (`834×1194`) |
| Desktop | **320 px** | as today | 260 to 360 px made almost no difference: 13 to 15 % of the map at `1280×800` |

Measured 2026-12-24 with the app's own card placement, all 32 pins:

| Phone | Card | Map covered | Tapped pin hidden | Other markers hidden (average) |
| :--- | :--- | :--- | :--- | :--- |
| `412×915` | today | 78 % | 31 of 32 | 4.3 |
| `412×915` | new | 44 % | 8 of 32 | 3.0 |
| `360×740` | today | 83 % | 31 of 32 | 4.4 |
| `360×740` | new | 51 % | 15 of 32 | 3.5 |
| `667×375` | today | 47 % | 7 of 32 | 2.2 |
| `667×375` | new | 27 % | 0 of 32 | 1.7 |

The price: every card scrolls on phones, about 125 px on average and 195 px at most.

**`Depth` view, phones:** the same card, so it covers fewer icons: floating button, scrolling text, fade, `240×200`, beside the icon.

| Phone, `Depth` | Other icons covered today (average, worst) | New |
| :--- | :--- | :--- |
| `412×915` | 9.9, 16 | 6.9, 12 |
| `360×740` | 10, 13 | 6.5, 9 |
| `667×375` | 7.2, 11 | 2.3, 4 |
| `844×390` | 15.6, 26 | 4.4, 13 |

**Top line of the card in `Depth`, phones and tablets:** at 240 and 280 px the badge and `0–2,150 m • Midnight Zone` wrap onto two lines. The badge never wraps, and the card shows only the depth (`0–2,150 m`): the zone names are already on the column. Desktop keeps both.

**`Depth` view, tablets and desktop:** keeps the place and the 280 and 320 px widths of `depth-view-preview`. No button is cut off there (all 32 cards, ten window sizes from `641×900` to `1440×900`, measured 2026-12-24 on `259010b`).

**Safety on larger screens, map and `Depth`:** the tallest card fits an `800×520` window with only 2 px to spare. If a card ever gets too tall, its text scrolls under the button there too; the button is never what gets cut. This replaces the `overflow-y: auto` on the whole card in `styles/10-depth-column.css`, which would scroll the button away.

Apart from the tablet width, the card looks as it does today on tablets and desktop. The experience card in the top bar has no button and does not change on any screen.

**Region cards** (`Zoom In →`) do not open on a phone tap, which zooms straight in. They can still open in a phone-sized window with a mouse or keyboard, so they get the same layout there, and their list loses its own scrolling: no scroll area inside another.

**Files:** `ts/ui/atlasCatalog.ts` (`fillAtlasPreviewCard`: scrolling part and button), `ts/ui/controllers/expeditionAtlas.ts` (region card), `styles/07-atlas.css`, `styles/10-depth-column.css`, `tests/ui/atlasPreviewCardContract.ts` (new, called from `tests/ui/smoke.ui.ts`), `REQUIREMENTS.md`. `ts/ui/depthColumn.ts` only if the card's placement needs it.

## Must-run tests
- `tests/ui/atlasPreviewCardContract.ts` (new; fails before the fix): for all 32 cards at `412×915` and `360×740` with touch, in the `Atlas` map (where it fails today) and the `Depth` view, really opened with its button, the button is fully inside the card; scrolled to the end, the last line is at least 12 px above the button.
- Same file: the card is at most `240×200` px on both phone sizes, 280 px wide at `834×1194`, 320 px at `1280×800`.
- `412×915`, touch: open `Indo-Pacific & Australia`, tap Coral Spawning, then Mantis Shrimp. The button shows at once, the text scrolls under the fade, the second card starts at the top, and the button starts the story.
- Same file: at `800×520` and `834×1194` every button is fully inside its card, in the map and in `Depth`, also with an extra long description.
- `412×915`, touch, `Depth`: tap an icon near the top and one near the bottom. The small card opens beside the icon with its button showing, its text scrolls, and badge and depth are on one line, also at `834×1194`.
- `667×375`, touch: the same with one card in the `Atlas` map and one in `Depth`.
- `1280×800` and `768×1024`: a pin card and a region card look as before, apart from the 280 px width on the tablet; so does the experience card in the top bar, also at `412×915`.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** a card without `onLaunch` (experience card) gets no button, no fade and no empty space for one.
- [x] **Idempotency & Re-Entry:** opening another pin resets the scroll; turning the phone with a card open keeps the button visible.
- [x] **History & Focus Hygiene:** `Tab` still reaches the button; the scrolling part can be scrolled with the keyboard; `Esc` still closes the card. No history entries.
- [x] **Panel-Swap Consistency:** N/A — no panel is swapped.

### Track B — Visual, Simulation & Standards Retrofit
N/A — no canvas, episode or copy changes.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 699 tests; browser suite (`smoke.ui`, `update.ui`) also passes |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-24 | Claude, `:8124`, headless Chromium: all 32 cards at three phone, two tablet-size and one desktop window; touch, keyboard, `Esc`, turning the phone |
| Local checkpoint commit (`fix(map-card-button-cut-off-phone): implemented`) | | | Clean git tree before review |
| `/check-code 20261223` | PASS | 2026-12-24 | Reviewed 9ac2103, fixes verified at 3d2b748; fixed: M1 (e531b53: one tap on a map pin could start its story, because the button opened under the finger), S1 (2a8a7c2), S2 (03408bb), S3 (3d2b748); listed: S4, N1 (`plans/fixes/findings/20261224-map-card-button-cut-off-phone/` F8, F9); not settled: the top bar test failed 2 of 21 runs with this change and 0 of 34 without it, cause unknown |
| `/check-ui plans/fixes/map-card-button-cut-off-phone 20261223 http://localhost:8124` | PASS | 2026-12-24 | short check; Reviewed e531b53, fixes verified at ae15199; Claude's server; fixed: S1, S2 (ae15199); listed: S3, N1, N2, N3, N4, N5, N6 (`plans/fixes/findings/20261224-map-card-button-cut-off-phone/` F1 to F7; S3: Vijay, *"List it for later"*); simulated input; blocked: real phone (Vijay) |

## 5. Decision Log
- 2026-12-24 · Ideation · Floating button, scrolling text, smaller card on phones · rejected: description cut to three lines (loses text) · Vijay: *"make the action button floatable and the content underneath scrollable"*
- 2026-12-24 · Ideation · Claude's additions, shown in the mock-up: a fade behind the button that goes away at the end of the scroll
- 2026-12-24 · Ideation · Card sizes: phones 240 px wide and at most 200 px high, tablets 280 px, desktop 320 px · rejected on phones: 200 to 230 px wide (4-line titles, or less text for little gain), 180 px high (one line of text less), 320×220 (hides the tapped pin on 26 of 32) · Vijay left the choice to Claude: *"Find the ideal width for the info panel for each of 1. desktop/laptop (as is might be good) 2. tablet 3. phones (really important here)"*
- 2026-12-24 · Ideation · The `Depth` view gets the same treatment · Vijay: *"make sure depth view gets the same treatment too"*
- 2026-12-24 · Ideation · In `Depth` on phones and tablets the card drops the zone name so its top line does not wrap (Claude, shown in the mock-up)
- 2026-12-24 · Fix Spec · Mock-up with the final sizes for map and `Depth`, phones and tablets, accepted · Vijay: *"looks so good :). lets record all this and continue when the new compute cycle starts"*
- 2026-12-24 · Build · `ts/ui/depthColumn.ts` changed too: it builds the depth text of the card. `ts/pwa.ts`: cache version v167
- 2026-12-24 · Build · The fade is a mask on the text instead of a colored strip, so it fits every card background. While the text has the keyboard focus, up and down scroll it instead of moving between markers
- 2026-12-24 · Build · Desktop compared with the day branch at `1280×800`, all 32 pin cards and 4 region cards: nothing moves, except the button by half a pixel where the small line has two rows
- 2026-12-24 · Review · On the map, a tap now opens the card on `click`, as in `Depth`, and no longer on `pointerdown`: the new button could open under the finger and get the same tap (M1). A second tap on the pin still starts the story
- 2026-12-24 · Review · In `Depth`, a tapped card that would leave the screen scrolls into view, with 8 px to the edge (S1, and the older S2). Vijay: *"when taping on the sperm whale, if the whale is too close to the bottom, we can either scroll up a little bit and then show the card. If scrolling is not possible, we can move the card up a little bit"*. Moving the card up was not built: from every scroll position at `412×915`, `390×844`, `667×375` and `568×320`, scrolling was always enough
