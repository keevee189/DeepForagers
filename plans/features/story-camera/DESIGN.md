# Feature Spec: Story Camera (`story-camera`)

On an upright phone, every story shows what it is about: the camera keeps the important animals in view, and the labels stay off them.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Feature Spec | Implementation Ready | 2026-12-27 | Vijay: *"Spec approved"* |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"*, for phase 1 only (§2.10) |
| 2b — Checkpoint & Review | Pending | | Commit (`feat(story-camera): implemented`): |
| Archived | Pending | | |

- **Track:** `Both`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md), [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md), [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md) §3.5, [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md)
- **Source:** Vijay, 2026-12-24 and 2026-12-26: about 10 stories point at something unimportant on upright phones. First draft of 2026-12-13: commit `e8679b8`, branch `20261213-story-camera`
- **Closes:** the five bugs in §2.8

![Orca, Blue Whale, Bubble Net, Brine Pool and Gannet, each with its most important part outside the picture](shots/story-camera-phone.webp)
*`390×844` · from the left: Orca ch. 2 at 5 s, Blue Whale ch. 3, Bubble Net ch. 2, Brine Pool ch. 1 and Gannet ch. 1 at 15 s · `989e7bc` · 2026-12-27*

## 1. Problem & Root Cause
1. **Stories stand too far right.** `episodeAnchorX()` (`ts/sim/refitEpisode.ts`) puts the centre of a story at 56 % of the width, but never closer than 260 px to the left edge. On a 390 px phone that is 67 %, so there are only 130 px to the right of it. Whale Fall and Black Smokers are the two exceptions: they stand in the middle, and look right.
2. **The camera never moves.** `cameraX` is 0 in every story. Only the Hero Divers have a camera that follows.
3. **Labels don't know what matters.** Only Electric Ray, Mantis Shrimp and one sign of the Black Smokers tell the labels where not to go (`addSceneExclusion`).
4. **Wide labels are cut off.** `computeFixedSlots` (`ts/render/sceneLabels.ts`) reckons with a width of 112 px, and some labels are wider.

### What the pictures show
All 24 stories, all chapters, at 5 and 15 s, X-Ray on, compared with `1280×800`. Other moments were not looked at.

| | Stories | What is wrong upright |
| :--- | :--- | :--- |
| **A. The story is lost** | `orca_wave_wash` | The seal's ice is cut off at the right, the orcas come from outside the left edge, the coast is never seen |
| | `blue_whale_gulp` | Ch. 1: hardly any whale. Ch. 3 and 4: its head and throat are outside, during and after the big gulp |
| | `bubble_net` | The right-hand whales are cut off, and in ch. 2 the net stands at the edge |
| | `brine_pool` | The right shore is missing, the left one with its mussels is a sliver |
| | `gannet_plunge_dive` | Ch. 1 and 2: the bird is behind the readouts at the top |
| **B. Cut off or off-centre** | `mantis_shrimp_strike`, `manta_ricochet`, `larvacean_mucus_palace` | Ch. 1: tail, wing or house cut off at the left |
| | `swordfish_bullet_time`, `sailfish_invisible_sword` | Tail at the left edge; in ch. 4 the sword or the other hunters at the right edge |
| | `cuttlefish_hypnosis` | Ch. 4: the dolphin is cut off |
| | `thresher_whip` | Very small: 154 px long, on desktop 486 px |
| | `brinicle` | The icicle stands right of the middle |
| **C. Fine** | the other 11 | Nothing important is missing |

## 2. Proposed Feature

### 2.1 Each story says what matters
- One list per story and chapter: the **focus**, one animal or a group. The first is the **lead**, and a **second actor** can follow. Vijay: *"sometimes it is about just one (spermy), sometimes it is about a group."* Example: the Mantis Shrimp leads, the snail is the second actor.
- It gives the live place and size of each one. The camera and the labels both use it, so that they can never disagree.

| Story | Focus, the lead first |
| :--- | :--- |
| `orca_wave_wash` | The orcas lead in every chapter (ch. 1: the spying one), the seal on its ice is the second actor. The camera is on the seal when it is washed off and when it escapes to the coast |
| `blue_whale_gulp` | The whale leads, the krill swarm is the second actor. If the whole whale does not fit: its head and throat in ch. 1 to 3, its heart in ch. 4 |
| `bubble_net` | The whale that dives, blows the net and lunges leads. The krill in the net is the second actor, the other whales are background |
| `brine_pool` | Ch. 1 and 4: the shore with its mussels leads · Ch. 2: the carcass · Ch. 3: the eel. Second actor: the shore in ch. 2 and 3, the eel in ch. 1 and 4 |
| `gannet_plunge_dive` | The bird leads in every chapter, the fish swarm is the second actor. In ch. 1 the pan goes down to the fish and back up |
| Group B | The hero, then its prey or partner; written down for each story before its phase is built |

### 2.2 The camera, on upright phones
- It centres on the focus. If not everything fits, the lead is completely in view, or as much of it as the screen can hold. §2.3 names the exceptions.
- It moves gently and never jumps, also not at chapter changes. Small swimming movements do not move it. A chosen chapter opens with the right view.
- **Up and down too, where needed:** the focus stays between the readouts and the Story Panel. So far only the Gannet needs it.
- With reduced motion it stands still within a chapter, unless the actor of a key moment would be out of view. There are no pans to the second actor; a small arrow at the edge points to it.
- **Sizes stay as they are,** except the Thresher's (§2.4). The camera moves; it does not zoom.
- Desktop and tablets do not change, apart from the zoom in §2.7. Sideways phones change only in the Orca story and in ch. 1 of Whale Fall.

### 2.3 Lead and second actor
Vijay, 2026-12-27: the lead has the focus, and now and then the camera looks over to the second actor, so that the child knows where it is and what it is doing.
1. **Both fit on the screen:** the camera shows both and does not pan.
2. **They don't fit:** the camera pans slowly to the second actor and back. A pan takes about **3 seconds** each way, with a short look in between, and goes only as far as needed to show the second actor completely.
3. **Only before the action starts.** A pan begins only if the camera can be back before the lead's next key moment. If no gap is long enough, there is no pan in that chapter, and the arrow at the edge shows the direction.
4. **At a key moment the camera is on the animal that acts,** the lead or the second actor. It is there before the moment begins and stays until it is over. If both act at once, both are shown if they fit, else the lead.
5. **At most two pans in a chapter.** The best gap is one where the second actor does something small or the narration speaks of it; otherwise the longest one.
6. **Never during a replay.**

**Key moments are known already:** the 12 spotlights of each story (`ts/sim/episodeSpotlights.ts`) have a time and an animal, and stories run on a fixed clock. Example Orca: *4-Abreast Synchronized Line* is about the orcas, *Tilted Crest Washes Seal!* about the seal. A spotlight that is only a fact and no action is marked as such, and does not stop a pan. Real action without a spotlight is added to the focus list.

### 2.4 Two kinds of stories
- **All of group A**, and Swordfish and Brinicle, already draw with `cameraX`: here the camera is enough.
- **The rest of group B** places its animals by a share of the screen and ignores `cameraX`. There the layout is corrected story by story, from the same focus list.
- **Thresher:** nothing is cut off, it is small so that shark, tail and fish always fit together (`computeThresherLens`). Upright it becomes about 250 px long. The shark leads, the fish are the second actor. **Condition:** at the strike in ch. 3 and in its replay, the shark, the raised tail and the nearest fish are all in view; if 250 px is too big for that, it gets smaller.
- The split comes from reading the code. The build confirms it for each story before it relies on it: drawing, spotlights, taps and labels must all move together.

### 2.5 Labels keep off the focus
- In every story and on every screen, the focus is a no-label zone (`addSceneExclusion`). A label may touch the animal it names only with its line.
- **No free place:** the label is left out, as `computeFixedSlots` does today. The zone is then the lead, not the whole group, so that big animals keep their labels.
- Labels use their real width, so none is cut off at 390 px.

### 2.6 The Orca story (from `wave-scene-orcas`)
Approved on 2026-12-25 and unchanged: land at most 20 % of a sideways screen, about twice as much water between ice and coast, no part of an orca on land, a camera that follows the orcas (now with §2.3), and a **sideways drag** upright that eases back after letting go. Details, files and tests are in that card. The card is archived together with this spec.

### 2.7 Two more bugs of the same kind
- **Whale Fall, ch. 1, sideways phone:** while the whale sinks, only its back shows at the bottom edge for about 6 s (`computeTargetCameraDepth`, `ts/sim/sceneCamera.ts`). The whale stays completely in view.
- **Turning the phone during the 2× X-Ray zoom:** the animal is lost, because the zoom stays on a point of the screen. The focus list knows where the lead is now, so the zoom stays on and moves there; if the animal cannot be shown well, it zooms out. An inspected animal that is not in the focus list is found as tried in the card. Holds for every story with a zoom, on phones, tablets and a resized window.

### 2.8 Bugs that this feature closes
Nobody fixes these on their own. When the feature is built, each is checked in the app and closed with it, or taken off again if it is still there.

| Bug | Where it is noted | Solved in |
| :--- | :--- | :--- |
| Orca: too little water, orcas on land, camera stands still | card [`wave-scene-orcas`](../../fixes/wave-scene-orcas/DESIGN.md) | §2.6, phase 2 |
| Turning the phone while zoomed in loses the animal | card [`zoom-loses-animal-when-turning`](../../fixes/zoom-loses-animal-when-turning/DESIGN.md) | §2.7, phase 3 |
| The sinking whale almost leaves the screen | findings `20261226-low-seabeds`, `C.261226171006` | §2.7, phase 2 |
| The Mantis Shrimp's tail is cut off | findings `20261226-low-seabeds`, `C.261226171008` | §2.4, phase 3 |
| Wide labels are cut off on upright phones | findings `20261226-text-labels`, F3 (M9) | §2.5, with each story; all by phase 3 |

### 2.9 Not here
- **Pinch, zoom and free exploring:** a second spec, after this one. Until then a pinch zooms the whole page, as today. The ideas are in the draft (`e8679b8`, §2.3, 2.4, 2.6 and 2.7), and stay valid.
- **A desktop-sized scene on phones** and **moving all labels to a layer of their own** (draft §2.1 and 2.5): only needed for zooming.
- Hero Divers: they have a camera already.

### 2.10 Order of the build: three phases
| Phase | Stories | What it shows |
| :--- | :--- | :--- |
| **1. One story** | Blue Whale | The camera itself: is it calm, does it stay on the whale, is the slow pan to the krill pleasant? |
| **2. About half** | Orca first, with a short look by Vijay; then Bubble Net, Brine Pool, Gannet, Swordfish, Brinicle, and Whale Fall sideways | The same camera in every story that draws with `cameraX` already |
| **3. All** | Mantis Shrimp, Manta, Larvacean, Sailfish, Cuttlefish, Thresher; the zoom when turning the phone; the labels of the other 11 stories | The stories whose layout is reworked one by one |

- **Stop after phase 1.** Vijay looks at it on his phone, and this spec is refined from what he sees: the speed of the pans, how calm the camera is, what counts as "in view". **Phase 2 starts only on his word.** The same stop comes after phase 2.
- **Blue Whale first,** because it needs only the camera. Orca also gets more water, a new escape timing and the drag, so a problem there would be harder to place. What Blue Whale cannot show is the camera going to a second actor at its key moment; Orca does that at the start of phase 2.
- **Labels go along with each story** (§2.5). Whatever is shared by all stories is switched on per story until phase 3.
- Each phase is built, checked and merged on its own. The spec is archived, and the five bugs are closed, after phase 3.

### 2.11 Files
| File | Change |
| :--- | :--- |
| `ts/sim/storyFocus.ts` (new) | The focus list for each story and chapter |
| `ts/sim/storyCamera.ts` (new) | Where the camera should be, and its gentle movement; pure functions |
| `ts/sim/episodeUpdate.ts`, `ts/sim/refitEpisode.ts` | Move the camera at every step; place it again after turning the phone |
| `ts/app.ts`, `ts/app/routing.ts` | Start with the right view |
| `ts/episodes/featureWorldPos.ts`, `ts/render/hitTest.ts` | Only where a story does not follow the camera yet |
| `ts/render/sceneLabels.ts`, `ts/renderer.ts` | No-label zones, real label width |
| Group B: the story's own files in `ts/episodes/` | Layout from the focus list |
| `ts/sim/sceneCamera.ts` | The sinking whale |
| `ts/app/bindings.ts` | The zoom follows the animal when the phone is turned |
| Orca | As listed in `wave-scene-orcas` |
| `tests/story-camera.test.ts` (new) | See below |
| `REQUIREMENTS.md`, `canvas-callouts-spec.md`, `episode-platform-and-ux-spec.md`, `plans/episodes/DESIGN_TEMPLATE.md` | Every new story needs a focus list |

### 2.12 Automatic checks
At `360×640` and `390×844`, through each whole story:
- at every key moment, the animal that acts is completely in view, or fills the view if it is bigger
- between them the lead is in view, except during a pan, and on entrances and exits that are written down
- Thresher: the condition of §2.4 holds through the strike and its replay
- a pan to the second actor is over before the next key moment, and there are at most two in a chapter
- the camera never moves faster than its limit, across chapters too
- no label is cut off, and none covers the focus
- taps and spotlights land on the animals while the camera moves
- at `844×390`: Whale Fall ch. 1, the whale is completely in view while it sinks
- `390×844` to `844×390` and back, every story in `EPISODE_INSPECT_HEROES`: the inspected animal is in view after turning
- at `1280×800` the camera stays at 0

## What this change can break
- **Stories:** phase 1: only `blue_whale_gulp`. By the end of phase 3: `orca_wave_wash`, `bubble_net`, `brine_pool`, `gannet_plunge_dive`, `mantis_shrimp_strike`, `manta_ricochet`, `larvacean_mucus_palace`, `swordfish_bullet_time`, `sailfish_invisible_sword`, `cuttlefish_hypnosis`, `thresher_whip`, `brinicle`, and `whalefall` sideways. Turning while zoomed in: every story with a zoom
- **Elsewhere:** labels in all stories (by phase 3), taps, spotlights, 2× X-Ray zoom, turning the phone, Ocean Reel
- **Sound and smoothness:** narration and sound no. Timing only in the Orca story (the seal's escape). The camera is new constant movement, so smoothness is checked

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** no new setting or link option.
- [ ] **Idempotency & Re-Entry:** opening the running story again keeps chapter, time and view. Turning the phone places the view again.
- [ ] **History & Focus Hygiene:** a drag adds no history entry and opens nothing.
- [ ] **Panel-Swap Consistency:** N/A, no panel changes.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** no jumps at chapter changes; narration still fits; near and far animals keep their 2.5D movement (`is25dScene`), and taps follow it; labels stay clear of the panels; replays keep their three beats, and the camera rests during them (§2.3).
- [ ] **Factual claims & telemetry:** no new claims or numbers.

## 4. Open Questions
None.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; turning, drag, `Esc`, Back) | | | |
| Phase 1 on Vijay's phone, then his word for phase 2 | | | |
| Phase 2 on Vijay's phone (Orca first), then his word for phase 3 | | | |
| Local checkpoint commit (`feat(story-camera): implemented`) | | | |
| `/check-code <base-branch> plans/features/story-camera` | | | |
| `/check-ui plans/features/story-camera <base-branch> <url>` | | | |

## Decision Log
- 2026-12-13 · Pilot on the Orca story, then story by story · one big change for all · kept
- 2026-12-24 · `wave-scene-orcas` becomes part of this spec · building it alone · Vijay: *"we can merge both of those into one spec next week"*
- 2026-12-26 · The cut-off labels (M9) belong here · fixing them in `text-labels` · Vijay: *"that will automatically fix the text labels"*
- 2026-12-27 · A story says once what matters, for camera and labels; it can be a group · one hero per story · Vijay: *"we need to focus on the story"*
- 2026-12-27 · A new file from today's day branch; the draft's branch stays as an archive · going on in the old branch, 1,106 commits behind · Vijay: *"yes just the spec from it and create a proper feature file"*
- 2026-12-27 · The lead has the focus; slow pans to the second actor, only before the action starts · quick glances on a clock (tiring, and could miss the key moment) · Vijay: *"like a 3 second pan when the action has not started yet"*
- 2026-12-27 · At a key moment the camera is on the animal that acts, the second actor too · always the lead · Vijay: *"we should make sure the camera is on the actor when a significant action is done by it"*
- 2026-12-27 · The 13 stories of groups A and B are the ones to do (Q2) · only group A · Vijay: *"Yes, these 13"*
- 2026-12-27 · Leads and second actors of group A as in §2.1 (Q3); in the Brine Pool the lead changes with the chapter · the eel leads throughout · Vijay: *"Yes, these leads"*
- 2026-12-27 · Pinch and free exploring get a second spec (Q1; changes the decision of 2026-12-13) · both together, or only stopping the page zoom now · Vijay: *"Yes, second spec"*
- 2026-12-27 · The Thresher gets bigger upright, about 250 px (Q4) · keeping its size, with shark and fish always together · Vijay: *"Yes, bigger"*
- 2026-12-27 · Open bugs about an animal or action that can't be seen are attached to this feature (§2.8) · fixing them one by one · Vijay: *"so that we can close all of those in one go when the feature is built"*
- 2026-12-27 · Turning the phone while zoomed in keeps the zoom on the animal (Q5) · zooming out · Vijay: *"Keep the zoom"*
- 2026-12-27 · Three phases: one story, about half, all; Blue Whale first (changes the pilot of 2026-12-13) · four steps beginning with Orca and Blue Whale · Vijay: *"do it in say 3 phases. phase 1 : just one. Phase 2: 50%, phase 3: all 100%"*, *"ye"*
- 2026-12-27 · A stop after phase 1 to refine this spec · building on without a look · Vijay: *"what is important is step 1 should be only one episode so we can validate it and refine the requirements if needed"*
