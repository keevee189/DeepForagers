# Feature Spec: Depth view with a fixed preview (`depth-view-preview`)

The preview card gets its own place at the top right, the icons move left, and one animal is already open when the player arrives.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Feature Spec | Implemented | 2026-12-24 | Vijay: *"641 px and onward sounds good. spec approved"* |
| 2a — Build & Polish | Approved | 2026-12-24 | Vijay: `/build depth-view-preview`, then `/verify-build depth-view-preview` |
| 2b — Checkpoint & Review | PASS | 2026-12-24 | Commit (`feat(depth-view-preview): implemented`): `5b236b0`; built by Opus 5.6. Consultation: S1 right as it is (*"no biggie. it is transient. we should ignore. this is not a bug"*); S2 break mark on the ruler line (*"can we put that on the line with the markers"*, *"perfect"*), size *"B, bigger"* |
| Archived | Implemented | 2026-12-24 | Vijay: *"Verified, archive it"* |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `depth-preview-card-coverage` and Vijay's ideas, 2026-12-24
- **Build order:** before `phone-view` (Vijay, 2026-12-24)
- **Builds on:** [`depth-column-explorer`](../depth-column-explorer/DESIGN.md)

## 1. Why
In the Atlas `Depth` view, the preview card opens beside the icon and covers others: up to 26 of 32 on an upright tablet (`834×1194`), up to 13 at `1280×800`. In the mock-up it covers **none** on either screen.

![Mock-up, upright tablet](shots/tablet.webp)
*Mock-up `834×1194`. The ruler will be narrower than shown.*

![Mock-up, desktop](shots/desktop.webp)
*Mock-up `1280×800`.*

## 2. What changes (tablet and desktop)
1. **Card:** always at the top right, 10 px from the edges; 280 px wide on tablets, 320 px on desktop. `_positionCard` (`ts/ui/depthColumn.ts`) no longer searches for a spot. The Atlas map keeps its own placement. An open group keeps its card below the group.
2. **Icons:** left of the card, more of them to the left. Same rows and same order as today. The gaps vary a little, but from a fixed seed, so an icon is always in the same place. Never closer than today's tap spacing, and more spread out on desktop.
3. **Ruler:** about 34 px wide (88 today), numbers without "m".
4. **Depth pill:** crosses the ruler's line a little and sits mostly left of it. It keeps its "m". Long texts such as `Shallow den` may reach further right.
5. **Zone names:** small, along the dotted lines, where neither the card nor an icon covers them.
6. **One animal is open at the start:** highlighted, with its card and depth.
   - A random one of sperm whale, cuttlefish, Humboldt squid, Cape gannet and Cuvier's beaked whale, picked each time the view opens.
   - The first visit always shows the sperm whale, and never the same animal twice in a row. For this, the last starting animal is saved on the device (`localStorage`, `deepforagers.depthStart`). Nothing saved, or storage blocked, means first visit.
   - Test mode always shows the sperm whale and saves nothing.
   - **Coming back from a dive or story** (Back, `Esc` or the home button) with the Depth view still chosen: the animal just left is open, not a random one, and nothing is saved. If it sits inside a group, the group's icon is highlighted.
   - It takes no keyboard focus. Closing it keeps it closed for that visit. If a search or filter hides the animal, none opens.
7. **The way to the card:** it can now be far from its icon. The card stays while the mouse moves towards it, even across other icons, and closes soon after the mouse stops elsewhere. Today it closes after 180 ms.

**Phones** (up to 640 px wide, or sideways and up to 500 px high: `isCompactCanvas()`, the same rule as in `phone-view`) keep today's layout and ruler, upright and sideways.
- The starting animal, or the one just left, is only highlighted; no card opens.
- A tap opens the card as today, beside the icon, and a tap on open water closes it. On a sideways phone it covers 6 to 9 other icons (measured 2026-12-24 with one icon each at `844×390`, `667×375` and `568×320`). Accepted: the player asked for it, and the window is too low for a free spot.

**Everything else gets the new layout.** Today the code picks the compact layout by the column's own width, under 700 px. An upright tablet (`768×1024`) falls just below that, so the new layout must ask "is this a phone?" instead.

## 3. Attached bug
`depth-preview-card-coverage`. After the build, count the covered icons again, worst case over **all** 32: 0 at `1280×800` and `834×1194`, at most 6 at `768×1024` (counted for a card at the top right before the icons moved) and at `641×900`, the narrowest window with the new layout (not counted yet, see Q1). Then close it. **Done 2026-12-24:** 0, 0, 0 and 5; Vijay: *"Yes, close it"*.

## 4. Files
`ts/atlasDepth.ts` (layout), `ts/ui/depthColumn.ts`, `styles/10-depth-column.css`, `tests/atlasDepth.test.ts`, `tests/ui/depthColumnContract.ts`, `REQUIREMENTS.md`. Added in the build: `ts/ui/controllers/expeditionAtlas.ts` and `ts/app/routing.ts` (the way back to the animal just left), `tests/ui/smoke.ui.ts` (runs the new case).

## 5. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs:** a link that names an animal opens that one, not a random one.
- [x] **Idempotency & Re-Entry:** choosing `Depth` again while it is open does not pick a new animal. Resizing keeps the open one.
- [x] **History & Focus Hygiene:** the starting animal adds no history entry and takes no focus; `Esc` closes the card first.
- [x] **Panel-Swap Consistency:** changing between `Atlas` and `Depth` leaves no card behind in the wrong place.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no simulation, episode or X-Ray change.` The depths themselves do not change.

## 6. Tests and screens
- `tests/atlasDepth.test.ts`: same order and same rows as before; the same place on every call; no icon under the card's box at `1280×800` and `834×1194`; the starting animal: sperm whale with nothing saved, with a broken saved value and with storage blocked; never the same twice in a row, also after a reload.
- `tests/ui/depthColumnContract.ts`: start a dive from the Depth view, go Back: that animal is open. The same with `Esc` and the home button.
- `1280×800`, `834×1194`, `768×1024`: open every icon by mouse and reach its launch button. By keyboard: all icons, card and `Esc`.
- `390×844`, `844×390`, `568×320`: layout as before, one icon highlighted, no card until a tap; the card's launch button can be reached.
- Turning `390×844` ↔ `844×390`: no card opens by itself.

## 7. Settled question
- **Q1. Short tablets and small windows** (641 to 800 px wide, not a phone): if the icons do not fit left of the card, the card stays at the top right and may cover up to 6 icons. The icons do not shrink. The 6 was counted at `768×1024` only; if a narrower window needs more, stop and ask Vijay.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| M1 of `/check-code`: no test that zone names stay clear of the card and icons | New | `45c2c78` | Browser case, with every icon's card, at three sizes |
| S1 of `/check-code`: an open animal that falls into a group on resize lost its highlight | New | `45c2c78` | Browser case |
| S2 of `/check-code`: tooltip of the deepest zone was missing on tablets and desktop | New | `45c2c78` | Read in the code |
| S2 of `/check-ui`: the "≈" in the middle of the 3,000 m line touched "Abyss & Trenches" at 800 and 834 px wide | New | `ee321e9` | Browser case at three sizes, close-ups at four |
| S3 of `/check-code`: offline cache version not raised (now v166) | New | `45c2c78` | Service Worker browser case |

## 8. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 699 tests; browser suite (`smoke.ui`, `update.ui`) also passes |
| Live browser check (screens in §6) | PASS | 2026-12-24 | Claude, `:8124`, headless Chromium: every icon by mouse to its button and by keyboard at the three large sizes; tap to launch at the three phone sizes |
| Local checkpoint commit (`feat(depth-view-preview): implemented`) | Done | 2026-12-24 | `5b236b0` |
| `/check-code 20261223` | PASS | 2026-12-24 | Reviewed 5b236b0, fixes verified at 45c2c78 and, with the `/check-ui` fix, at ee321e9; fixed: M1, S1, S2, S3; listed: none |
| `/check-ui plans/features/depth-view-preview 20261223 http://localhost:8124` | PASS | 2026-12-24 | Claude's server. Reviewed de6879b, fixes verified at ee321e9; Must-Fix: 0; fixed: S2; listed: none; right as it is: S1 ("Shallow den" pill over the dolphin icon on tablets), N1 (no "Sunlight Zone" name on upright tablets); phones with simulated touch; blocked: T12 (rig-throttled rAF: map 29 %, Brinicle 89 %, Depth 43 %), Vijay checks it by hand |

## Decision Log
- 2026-12-24 · Ideation · Card always at the top right · rejected: smaller card, docking it lower, accepting it · Vijay: *"make the preview open on the top right for all the pins"*
- 2026-12-24 · Ideation · Slim ruler, icons to the left, one animal open · Vijay: *"much better and more informative from the get go"*
- 2026-12-24 · Spec review · Last starting animal saved on the device; coming back opens the animal just left · Vijay: *"there were some valid points"*
- 2026-12-24 · Ideation · Depth pill · Vijay: *"just cross the line , but still left titled"*
- 2026-12-24 · Spec review · "Phone" means the same as in `phone-view`; on a sideways phone a tap opens the card as today · rejected: the fixed card there, because the window is too low
- 2026-12-24 · Feature Spec · Q1: from 641 px up to 800 px the card stays at the top right and may cover up to 6 icons · rejected: shrinking the icons (harder to tap); starting the rule at 700 px, which left 641 to 699 px undecided · Vijay: *"641 px and onward sounds good. spec approved"*
- 2026-12-24 · Build · Three files added to §4: the Depth view cannot know which animal was just left without `ts/app/routing.ts` and `ts/ui/controllers/expeditionAtlas.ts`, and `tests/ui/smoke.ui.ts` runs the new browser case
- 2026-12-24 · Build · Ruler 36 px, so that `3,000+` fits. A zone name with no free spot under its own dotted line sits just above the next one (Sunlight Zone on desktop)
- 2026-12-24 · Build · Columns under 700 px that are not phones keep today's 620 px height, and with it today's rows and 46 px spacing; at the map's height they would fold into groups
- 2026-12-24 · Build · Covered icons, worst case over all 32: 0 at `1280×800`, `834×1194` and `768×1024`, 5 at `641×900`
- 2026-12-24 · Build · On upright tablets from 768 to 834 px wide the name "Sunlight Zone" is left out: icons fill both places along its lines
- 2026-12-24 · Review · Tablets and desktop: the "≈" break mark sits on the ruler line under `3,000+`, 24 px, because in the middle of the dotted line it read as "approximate". Phones keep it there until `phone-view` · rejected: leaving it out; moving "Abyss & Trenches" to the far right, where 2 to 9 of the 32 cards would cover it · Vijay: *"that looks even more obvious now. i did not even know what it meant when it was next to the text"*
