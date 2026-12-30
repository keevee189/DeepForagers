# Feature Spec: Name the animals in a story, first in Vertical Migration (`episode-animal-names`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-29 | Vijay: *"Spec approved"* · committed `spec(episode-animal-names): approved` |
| 2a — Build & Polish | Complete | 2026-12-30 | Built on `20261230-episode-animal-names` from `20261230-feature` (`05d56bf4`) |
| 2b — Checkpoint & Review | PASS | 2026-12-30 | Commit (`feat(episode-animal-names): implemented`): `c56c501d`, fixes `5c6810be`; built by Gemini Helium (Medium); adversary review by Gemini Neon (Medium) |
| Archived | Archived | 2026-12-30 | Moved to `plans/features/shipped/episode-animal-names` via `/ship-build` |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md), [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md) §1.8
- **Source:** Vijay, 2026-12-29, after previewing `splash-animal-highlight`: *"the great vertical migration has so many creatures, but very little tagging"*
- **Size:** L · shared code for names and spotlights, about ten files with small changes each
- **Depends on:** `splash-animal-highlight` (not in the feature branch when this was written). Build only once it is there.

## 1. Problem & Root Cause
`splash-animal-highlight` names an animal on a dotted circle. In stories that hardly shows:
- Only wild animals from `WILDLIFE_CATALOG` can get a name. `spawnEpisodeWildlife()` (`ts/app/wildlife.ts`) gives them to 5 of 24 stories. The other 19 draw all their animals themselves.
- In Vertical Migration (`dvm`), the sleeping penguins, leopard seal, sperm whales and orca are drawn by the story (`drawDvmSleepingPredators()`), so they can't get a name.
- A name can start while a spotlight is on: two highlights at once.
- When the hero swims through at 52–74 s, meeting a lanternfish or comb jelly starts two more spotlights (`lanternfish_counter_illum`, `burglar_alarm`). They push the story's own spotlights back by up to 6 s. In one simulated run on desktop, "Snoozing Top Predators" never appeared at all.
- `spawnEpisodeWildlife()` asks for `'jellyfish'`, which isn't in the catalog (the crown jelly is `biolum_jelly`), so that animal has been missing without a message since the story was made.

## 2. Proposed Fix & Files Touched
### Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-29 | **One highlight at a time, a break of 3 s between two names, each animal once per story** | Several at once | Vijay: *"1. one highlighting at a time 2. 3 seconds of break 3. one animal, only once in an episode"* |
| 2026-12-29 | **A spotlight counts as a highlight:** no name during one. An animal that a spotlight names is done | Names beside spotlights | In the proposal he said *"Yes, start ideate"* to |
| 2026-12-29 | **A fixed list per story** with times. "Rarest first" stays for open dives | Automatic choice | In the plan he said *"1"* (yes) to |
| 2026-12-29 | **Plain names in stories** ("Lanternfish", not "Cyan flash!") | The short names of the dives | Same plan: the name must tell which animal it is |
| 2026-12-29 | **"Snoozing Top Predators" gives way to four names** where they fit on the screen | Keep both | Same plan. It stays on phones, see below |
| 2026-12-29 | **Not on screen, no name** | Point at the edge | Same plan |
| 2026-12-29 | **Vertical Migration first,** the other 23 stories later, each with its own list for Vijay | All at once | Same plan: he watches this one first |

**Changed while writing, after simulating the story. Named to Vijay one by one before his *"Spec approved"* (2026-12-29):**
| Change | Why |
| :--- | :--- |
| Between a name and a spotlight at least **0.5 s**, not 1 s | The gap from 17.6 to 22.5 s is too short for 1 s on both sides |
| **No crown jelly.** The dead `'jellyfish'` line goes | The catalog puts it at 1,020–2,150 m; this story ends at 580 m |
| **The two spotlights from meeting an animal are off in this story,** on all screens | They push everything else back. The lanternfish one repeats the story's own "Ventral Counter-Illum" at 22.5 s. Lost: the badge "Comb Jelly Alarm Wave". Sound and sparkles stay |
| **Phones keep "Snoozing Top Predators"** | Upright, the orca is off screen too, not only the penguins and the leopard seal. Phones must not lose more than they gain |

### The list for Vertical Migration
Seconds of `ep.elapsed`. A name starts as soon as its animal is on screen and a place is free, from *Earliest* to *Latest*. After that it is skipped.

| # | Name | Points to | Earliest | Latest | Phones |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Lanternfish | the wild lanternfish nearest to the middle | 18.1 | 18.5 | yes |
| 2 | Sleeping sperm whale | the deeper whale (`dx -74`, 29 m) | 41.2 | 41.7 | upright only |
| 3 | Sleeping penguins | the group on the left floe | 47.7 | 48.2 | no |
| 4 | Sleeping leopard seal | the seal on the right floe | 63.6 | 68.0 | no |
| 5 | Sleeping orca | the orca (`dx +128`, 9.5 m) | 70.1 | 74.5 | no |

With the spotlights "Krill Swarm Leads Ascent" and "Glass Squids & Comb Jellies", eight kinds of animals are named. There is no name in the last chapter: every kind had its turn.

### How it behaves
1. **Same look** as in `splash-animal-highlight`: circle, font, sizes, colours, 3.5 s, fades, above or below, hidden during the X-Ray zoom.
2. **A list replaces the automatic names.** In a story with a list, `updateWildlife()` queues no names. Encounters keep their sound, sparkles, startle and log entry. Stories without a list stay as they are.
3. **When a name may start:** no name is showing, the last one ended at least 3 s ago, no spotlight is on, the last one ended at least 0.5 s ago, and the time is in its window. The *Latest* times keep the name clear of the next spotlight.
4. **The 3 s break holds everywhere,** also in open dives and stories without a list. If `splash-animal-highlight` has it by then, use that one.
5. **If the first place is taken** (panel, label), it waits within its window as usual.
6. **Names follow the animal as drawn.** The positions of the four sleepers move out of the drawing code into one pure function in `ts/episodes/dvm.ts`, used by both. The picture must not change.
7. **Circle size:** big enough to go around the drawn animal (the penguins as one group), set while building.
8. **"Snoozing Top Predators"** starts only on phones (upright: canvas up to 640 px wide; sideways: `isLandscapePhone`), at its time of today. Its key stays, so there are still 12.
9. **Pause, chapter jump, restart, screensaver:** as spotlights and names do today. After a jump, names whose *Latest* has passed don't come. After jumping back or restarting, they can come again. Turning a phone or resizing keeps what has been shown.

### Files Touched
- `ts/sim/episodeAnimalNames.ts` (new): the lists per story and the pure rule for when a name may start
- `ts/sim/animalNames.ts`, `ts/render/animalNames.ts`: names for animals that are not in `state.creatures`; the 3 s break
- `ts/types.ts`: a name may point to a story animal instead of a creature
- `ts/episodes/dvm.ts`, `ts/render/episodes/polarAbyssal/dvm.ts`: shared positions of the sleepers
- `ts/sim/wildlife.ts`: no automatic names in a story with a list; the two spotlights off in `dvm`
- `ts/sim/episodeSpotlights.ts`, `ts/sim/episodeUpdate.ts`: "Snoozing Top Predators" only on phones
- `ts/app/wildlife.ts`: the dead `'jellyfish'` line goes
- `ts/pwa.ts`: the new file in the offline list
- `rules/standards/episode-platform-and-ux-spec.md` §1.8: a story still declares 12 spotlights, but may leave one out on a screen where animal names take its place. `rules/standards/canvas-callouts-spec.md`: names in stories. `REQUIREMENTS.md`
- `tests/episode-animal-names.test.ts` (new)

### Tests that prove it
Each runs the whole story with `stepSimulation()` and `stepSpotlight()`:
1. `1280×800`: the five names come in order; never two highlights at once; 3 s between names; 0.5 s to every spotlight.
2. `768×1024`: the same five.
3. `390×844`: Lanternfish and Sleeping sperm whale only; "Snoozing Top Predators" comes at about 66 s.
4. `844×390`: Lanternfish only; "Snoozing Top Predators" comes at about 66 s.
5. With whale and seal as hero, no spotlight starts more than 0.5 s after its planned time.
6. Jump to chapter 3 and back: the right names come, none twice in one pass.
7. Every ID that `spawnEpisodeWildlife()` asks for is in the catalog, for all stories.
8. A story without a list (`brinicle`) still gets its automatic names, now with the break.

## What this change can break
- **Stories:** `dvm`. Only the 3 s break: `brinicle`, `hydrothermal`, `whalefall`, `bubble_net`.
- **Elsewhere:** the 3 s break in all open dives; the screensaver clip of `dvm` (24–32 s, no name falls in it).
- **Sound and smoothness:** no change to sound, narration or timing of the story. One circle and one word at most.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — nothing about routes, history, focus or saved settings changes.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:**
  - `canvas-callouts-spec.md`: names keep clear of HUD, panels and labels; the 4-label limit is untouched.
  - `episode-platform-and-ux-spec.md` §1.8: 12 keys stay; the text is changed as above.
  - `episode-pacing-and-continuity-spec.md`: narration and chapters untouched; the sleepers move exactly as before.
  - `dimensional-rendering-spec.md`: the lanternfish circle uses its drawn 2.5D position.
  - `x-ray-spec.md`: names hide during the X-Ray zoom.
- [x] **Factual claims & telemetry:** no new claims. The story already shows and describes these animals asleep; the names repeat it. Check against the narration while building.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| M1: Clear active animal names when a spotlight starts (3 s cooldown) and skip drawing while `state.activeSpotlight !== null` | New | `5c6810be` | Test 9 (`tests/episode-animal-names.test.ts`, direct + `1.5×`/`2×` DVM); `/check-code` round 2 verified |
| S1: Use real `projectCreature25d()` + `depthToScreenY()` in `runDvm()` and step forward after Ch 2 / Ch 0 seeks in Test 6 | New | `5c6810be` | `tests/episode-animal-names.test.ts`; `/check-code` round 2 verified |
| S2: Remove unused `canStartAnimalName()` export and prefer on-screen creatures in `stepEpisodeAnimalNames()` | New | `5c6810be` | `local-tests.mjs`; `/check-code` round 2 verified |
| N1: Reset `animalNameSpotlightCooldownSec = 0` in `ts/app.ts` screensaver clear | New | `5c6810be` | `typecheck` & `build`; `/check-code` round 2 verified |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test && npm run test:exhaustive -- --unit-only` | PASS | 2026-12-30 | Essential unit tests: **889 pass, 0 fail**; exhaustive unit tests: **60 pass, 0 fail**; browser smoke (`episode:dvm`): **1 pass, 0 fail** (`1 of 56 browser tests; the whole essential suite runs in /check-daily`); at `5c6810be` |
| Live browser check (`1280×800`, `768×1024`, `390×844`, `360×640`, `844×390`) | PASS | 2026-12-30 | All 5 fixed names verified inside their dotted circles across Ch 1–3; `Snoozing Top Predators` on phones only; zero overlaps or errors |
| Vijay watches the story | Pending | | Is it too much to read beside the narration? Decides about the other stories |
| Local checkpoint commit (`feat(episode-animal-names): implemented`) | Done | 2026-12-30 | `c56c501d` (round-1 fixes: `5c6810be`) |
| `/check-code 20261230-feature` | PASS | 2026-12-30 | By Antigravity (Gemini Neon (Medium)). Reviewed c56c501d, fixes verified at 5c6810be; standards read: 5 of 7, not high-speed-replay-spec.md, episode-soundscape-spec.md; fixed: M1, S1, S2, N1; listed: none |
| `/check-ui plans/features/episode-animal-names 20261230-feature http://localhost:38625` | PASS | 2026-12-30 | Reviewed 5c6810be (built from c56c501d); Must-Fix: 0; fixed: none; listed: none; results: `.reports/shots/20261230-episode-animal-names-check-ui/` |
| `/check-feature plans/features/shipped/episode-animal-names http://localhost:37841` | PASS (hold answered) | 2026-12-30 | Reviewed `be9436a4` on `20261230-feature`; Must-Fix: 0; cross-feature hold `G.261230173055` and `N1` fixed at `4c3d3951` on `20261230-episode-animal-names-fixes` (awaiting sign-off); `npm test` 799/799, exhaustive unit 158/158; report: `plans/code_reviews/20261230_episode-animal-names_feature_check/report.md` |
