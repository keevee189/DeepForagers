# Feature Spec: Name the animal on its circle, not in the splash (`splash-animal-highlight`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec, first version | Replaced, never built | 2026-12-29 | Vijay: *"spec approved"*. Kept the big splash word and added a faint circle |
| Fix Spec | Implementation Ready | 2026-12-29 | Vijay: *"Spec approved"* · committed `spec(splash-animal-highlight): approved`. Rewritten after he looked at the splash and the circle in the app: *"it is very hard to associate them together"* |
| 2a — Build & Polish | Done | 2026-12-29 | Live polish applied: wider highlight range, once per species per dive, max 1 active, 3 s cooldown |
| 2b — Checkpoint & Review | PASS | 2026-12-29 | Commit (`feat(splash-animal-highlight): implemented`): `b4ca581f`, cooldown `8404cbd0`, review fixes `ba4e9a5d`; built by Antigravity (Gemini Helium (Medium)) |
| Archived | Implemented | 2026-12-30 | Approved for archival via `/ship-build`; listed: `N1`, `S1` (`plans/fixes/findings/20261230-splash-animal-highlight`) |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
- **Builds on:** `splash-one-at-a-time` (0740), merged into `20261230-feature` on 2026-12-29.

## 1. Problem & Root Cause
When the hero comes near an animal, a big splash word names it (`"Sleeping seal!"`). The word sits in a corner (phones) or in the middle (desktop, tablet), far from the animal, so the viewer has to search for it. The many animal names also make the splash feel overwhelming, although it is meant for what is really important.

In the code today:
- `ts/sim/wildlife.ts` starts the word with `addPopup()` when the animal is near the hero, even if it is outside the screen. It keeps no link to the animal.
- The circle around the animal (`flashTimer`, `ts/render/creatures.ts:2585`) fades in about 0.7 s, the word stays 3 s.
- An animal whose name has more than two words gets no name at all, because a splash must be short. Several of the rarest deep-sea animals are among them (Dumbo octopus, Yeti crab, Ghost octopus).

## 2. Proposed Fix & Files Touched
### Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-29 | **Animal names leave the splash.** The name stands on top of the circle around the animal, in the splash's font | Big word plus faint circle (first version) | Vijay: *"remove those animal names from the splash"*, *"splash is used for conveying something really important and we give the users a easy way to spot these rare animals"* |
| 2026-12-29 | **Size:** 18 px on desktop and tablet, 16 px on phones, upright and sideways | 18 px everywhere; 20 px | Vijay: *"16 for mobile, 18 for desktop"*. Between the text labels (12 / 11.5 px) and the splash (32 / 22 px) |
| 2026-12-29 | **At most two names at a time, the rarest first** | One; no limit | Vijay: *"only two at a time. If we need to decide, lets choose the rarest of them"* |
| 2026-12-29 | **Rarer = from a deeper zone.** Same zone: not so well known is rarer than well known. Still equal: the one nearer to the hero | How many of the kind are in the dive; real population numbers | Vijay: *"ones that we see often(near the day light zone) are not as rare as the ones from the deep sea"*, *"the not well knowns can be rarer"*. The last tie-break was in the proposal he said yes to |
| 2026-12-29 | **A name is never cut off** for a rarer animal. The rarer one waits and goes next, if it is still on screen | Replace at once | In the proposal he said yes to |
| 2026-12-29 | **No name where the animal gets a spotlight** at that moment (such as the first lanternfish) | Both | Vijay: *"agreed"*. The spotlight has a ring and a label already |
| 2026-12-29 | **Circle:** thin, dotted, `#46c8f5`, 50% opaque, as long as the name, static | 20% opaque (first version) | It now has to be found quickly. In the proposal he said yes to |
| 2026-12-29 | **Time:** 3.5 s, starting only when the animal is on screen | Start when near, even if outside | "3 to 4 seconds" in the proposal he said yes to |
| 2026-12-29 | **Story moments and `"DANGER!"` stay a splash,** with a circle without a word around what they point to. The hero's own words stay a splash without a circle | Everything small | In the table he said yes to |
| 2026-12-29 | **The animals without a name today get a short one** (marked "new" in the table below) | Leave them out | They are the rarest ones, and the two-word limit was only for the splash. Named to Vijay before his *"Spec approved"* |
| 2026-12-29 | **Wider highlight range, once per species per dive** (Phase 2a live polish) | Encounter-only range; once per individual animal | Vijay, after previewing: *"love it. Now that i am seeing it, i wish we can highlight more of the animals. Only restriction is we can highlight an animal only once"*, then chose: widen trigger range (keep max 2 & spotlight suppression) + once per species per dive |
| 2026-12-29 | **At most one animal highlighted at a time** (Phase 2a live polish) | Two at a time | Vijay, after previewing: *"lets just highlight one animal at a time. 2 feels an overload and creates anxiety"* |
| 2026-12-29 | **3-second wait after an animal name disappears** (live polish) | Start next name immediately | Vijay: *"One more polish for splash-animal-highlight: after an animal name disappears, wait 3 seconds before the next one starts"* |

### The words
**Small, on the circle.** Zone = zone of the shallowest depth in the animal's range in `WILDLIFE_CATALOG` (`minDepth`), with the app's own borders of 200 m and 1,000 m. "Well known" is a judgement for this list, not a scientific fact, and is never shown.

| Rarity | Zone | Known? | Names |
| :--- | :--- | :--- | :--- |
| 1, rarest | Midnight | Not so well known | Dragonfish! *(new)*, Burglar alarm! (crown jelly), Sea spider!, Yeti crab! *(new)*, Ghost octopus! *(new)*, Vent shrimp! *(new)*, Hagfish!, Rattail! *(new)*, Bone worms! *(new)* |
| 2 | Midnight | Well known | Dumbo octopus! *(new)*, Giant isopod! *(new)* |
| 3 | Twilight | Not so well known | Comb jelly!, Cyan flash! (lanternfish), Icefish!, Bottlenose whale!, Sleeper shark! |
| 4 | Twilight | Well known | Sleeping seal! (elephant seal), Click-click! (sperm whale), Greenland shark! |
| 5 | Sunlight | Not so well known | Crabeater seals!, Ringed seal!, Weddell seal! |
| 6, most common | Sunlight | Well known | Penguins!, Krill swarm, Orca nearby!, Leopard seal!, Beluga whale!, Sea star! *(new)*, Sea urchin! *(new)* |

**Splash, plus a circle without a word:** `DANGER!` (orca near a small hero), `HYPNOTIZED!`, `INK DECOY!`, `Salt shock!`, `JOLT!`, `STOLEN COPEPOD!`.

**Splash only, as today:** everything about the hero (`WHOOSH!`, `GILLS SHUT!`, `SPLASH!`, `Tusk tap!`, 💤 …).

### How it behaves
1. **Meeting an animal** stays as it is: same distance, once per animal, same sound, sparkles, log entry and startle. Only the word goes another way: into a new list of names instead of `addPopup()`.
2. **Waiting:** a name waits until its animal is on screen (the middle of the circle at least 24 px inside the visible part) and one of the two places is free. If several wait, the rarest goes first. After 8 s of waiting it is dropped. The same text never shows twice at once.
3. **Showing:** 3.5 s, with a fade of 0.2 s in and 0.35 s out. Circle and name follow the animal every frame, at the position and scale where it is drawn (also in the 2.5D view). If the animal leaves the screen, both disappear for good.
4. **Place of the name:** centred 8 px above the circle. If the top bar, a panel, a label or the other name is there, it goes below the circle. If both are taken when it should start, it keeps waiting. Once chosen, the side stays, so that the name never jumps. It moves sideways only so far that it isn't cut off at the edge.
5. **Look:** Chewy, the splash's colours and dark edge, edge width 3 px, no tilt and no bounce. Circle: line 1.6 px, dots `[1.5, 4]`, radius = animal size + 8 px, times its scale, at least 24 px.
6. **With other things:** names don't count as one of the 4 text labels and don't use the splash queue. They are drawn with the splash words, above the animals. A label or splash never moves for a name. Names hide while the X-Ray zoom is in, as spotlights do, and in Cinema mode they do what splash words do today.
7. **The old green ring** no longer appears when the hero meets an animal. It stays as the answer to a click on an animal (`ts/app.ts:1836`).
8. **Circle without a word:** as long as its splash word is really on the screen, also on phones, where words wait for each other. If its target is off screen when the word would start, the word still shows, without a circle: story words must not go missing. *(Changed from the first version, which dropped the word.)*
9. **Pause, chapter jump, new dive, screensaver:** names stop, clear and restart exactly where `popups` do.

### Files Touched
- `ts/types.ts`: the list of names in `SimulationState`; `wellKnown` and `shortName` on `WildlifeItem`; optional `target` on `PopupCallout`
- `ts/data.ts`: `wellKnown` and `shortName` for all 29 animals
- `ts/sim/animalNames.ts` (new): pure functions for rarity, waiting, choosing and time
- `ts/sim/wildlife.ts`: names instead of `addPopup()`; `DANGER!` keeps it, with its target
- `ts/sim/runtime.ts`, `ts/sim/episodeUpdate.ts`: optional `target` for the story words
- `ts/render/animalNames.ts` (new): circle, name and its place; `ts/renderer.ts` calls it next to `_drawPopups()`, with the position from `ts/render/sceneMath.ts`
- `ts/render/phoneSplash.ts`, `ts/render/episodesShared.ts`: tell which splash word is on screen, for the circle without a word
- `ts/render/episodes/sensoryReef/cuttlefishHypnosis.ts`, `ts/render/episodes/polarAbyssal/brinePool.ts`: their targets
- Where `popups` is made or cleared: `ts/app.ts`, `ts/simEngine.ts`, `ts/sim/tripState.ts`, `ts/app/routing.ts`, `ts/app/screensaver.ts`, `ts/sim/refitEpisode.ts`
- `ts/pwa.ts`: the new files in the offline list
- `rules/standards/canvas-callouts-spec.md` §1 (animal names as their own row, and what the splash is for) and `REQUIREMENTS.md`
- `tests/animal-names.test.ts` (new), and existing tests that expect animal names in `popups`

### Tests that prove it
Unit tests in `tests/animal-names.test.ts`:
1. All 29 animals have a short name and the rarity from the table.
2. Three animals at once: the two rarest show. Same rarity: the nearer one.
3. A rarer animal arriving later doesn't cut off a name, and goes next.
4. Off screen: waits, then shows for its full 3.5 s once on screen; dropped after 8 s.
5. No animal name in `popups` any more, except `DANGER!`; hero words still there, without a target.
6. An animal that starts a spotlight gets no name.
7. Place: above, else below, else wait; the side never changes while showing.

## What this change can break
- **Stories:** all 8 dives (animals along the way) and the stories with animals of their own or with target words: Brinicle, Hydrothermal Vents, Whale Fall, DVM, Cuttlefish, Brine Pool, and the others only where a wild animal passes.
- **Elsewhere:** splash words on all screens (`phoneSplash.ts`, `episodesShared.ts`), clicks on animals, X-Ray labels and spotlights near animals, the screensaver.
- **Sound and smoothness:** no change to sound, narration or timing. At most two extra circles and words per frame.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — nothing about routes, history, focus or saved settings changes.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:**
  - `canvas-callouts-spec.md`: bundled Chewy only; names keep clear of the live HUD, panels and labels; the 4-label limit is untouched; §1 updated in the same change.
  - `dimensional-rendering-spec.md`: circle and name use the drawn position and scale in the 2.5D view.
  - `x-ray-spec.md`: names hide during the X-Ray zoom; labels never move for them.
  - `episode-pacing-and-continuity-spec.md` / `episode-soundscape-spec.md`: no change to narration, chapter length or sound.
- [x] **Factual claims & telemetry:** new names are short forms of the names in `WILDLIFE_CATALOG`. No numbers, and rarity is never shown as a fact.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-29 | Full run at `ba4e9a5d`: `880/880` essential unit tests pass (`146` suites); `npm run test:exhaustive -- --unit-only`: `60/60` pass; changed-story browser smoke (`brine_pool`, `cuttlefish_hypnosis`): `2 of 56` pass (the whole essential browser suite runs in `/check-daily`) |
| Live browser check (`1280×800`, `390×844`, `844×390`) | PASS | 2026-12-29 | See `/check-ui` row below |
| Vijay's real phone | Pending | | 16 px Chewy on a bright scene: easy to read? |
| Local checkpoint commit (`feat(splash-animal-highlight): implemented`) | PASS | 2026-12-29 | `b4ca581f`, `8404cbd0` (3 s cooldown), `ba4e9a5d` (review fixes) |
| `/check-code 20261230-feature` | PASS | 2026-12-29 | By Antigravity (Gemini Neon (Medium)). Reviewed 8404cbd0, fixes verified at ba4e9a5d; standards read: 3 of 7, not episode-pacing-and-continuity-spec.md, episode-platform-and-ux-spec.md, high-speed-replay-spec.md, episode-soundscape-spec.md; fixed: S1, S2, S3; listed: N1 (`plans/fixes/findings/20261230-splash-animal-highlight`) |
| `/check-ui plans/features/splash-animal-highlight 20261230-feature http://localhost:35745` | PASS | 2026-12-29 | Reviewed `ba4e9a5d` (built from `14e596b9`); Must-Fix: `0`; fixed: none; listed: `S1` (`plans/fixes/findings/20261230-splash-animal-highlight`); results: `.reports/shots/20261229-splash-animal-highlight-check-ui` |
