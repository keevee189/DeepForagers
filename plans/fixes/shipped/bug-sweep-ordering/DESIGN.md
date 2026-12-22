# Fix Spec: The same bug order from every agent (`bug-sweep-ordering`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(bug-sweep-ordering): approved`, then stops. No skill, script, template or card changes until *"Start implementation"*.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-22 | Vijay: *"Spec approved"*. Draft asked for with *"Draft the spec"* |
| 2a — Build & Polish | Done | 2026-12-22 | Vijay: *"bug-sweep-ordering"*, after `/build` |
| 2b — Checkpoint & Review | PASS | 2026-12-22 | Vijay: *"Ready for review"*. Commit (`fix(bug-sweep-ordering): implemented`): `37ee338`, `agents@2f894c0` |
| Archived | Implemented | 2026-12-22 | Vijay: *"Verified, archive"*; agents merged first at `edfc80d` on his *"Yes, merge it"* |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-22, after the first real `/bug-sweep`: *"how come the ordering is different between the agents"*. Follows [`bug-sweep`](../bug-sweep/DESIGN.md).

## 1. Problem & Root Cause
Claude and a second agent ran `/bug-sweep` on the same cards on the same day. Both found the same 19 bugs in 18 stops, but gave 7 of them a different rating, so the lists were in a different order.

1. **The rating is one broad judgment.** Each agent picks High, Medium or Low itself.
2. **Medium and Low overlap.** "Takes unusual steps to hit" (Medium) and "few players would notice" (Low) both fit a brief glitch. That explains 4 of the 7.
3. **Order inside a bucket says little about the player.** It is Must-Fix first, then the oldest. Only 9 of the 19 bugs name a tier, so it is mostly age.
4. **The finder's knowledge is lost.** Whoever found the bug saw it happen, but the card doesn't record how much it matters.

## 2. Proposed Fix & Files Touched

### 2.1 Four questions in place of one rating
The answers are fixed words, worst first:

| # | Question | Answers |
| :-- | :--- | :--- |
| 1 | What goes wrong? | `blocked` · `looks wrong` · `no visible effect` |
| 2 | How do you hit it? | `on opening` · `using a feature` · `unusual steps` |
| 3 | How long does it last? | `stays` · `clears itself` |
| 4 | Who sees it? | `everyone` · `some players` |

**What the words mean** *(as first drafted; reworded after part A round 1, see §5. `player-impact.md` holds the current wording)*
- **`blocked`:** the player can't read, reach or use something, or gets missing or wrong content. A partly covered label counts if a word can't be made out.
- **`looks wrong`:** untidy or in the way, but everything can still be read and reached. Things that only touch belong here.
- **`no visible effect`:** the app does something wrong, but the card describes nothing a player would notice, or it can't be reproduced.
- **`on opening`:** opening the screen, or letting the episode play, is enough.
- **`using a feature`:** the player uses a normal control: X-Ray, voice, Settings, Shortcuts, Depth view, Quick Tour, or moving around with `Tab`.
- **`unusual steps`:** one-time setup (such as the adult voice setup), jumping between chapters in a certain order, acting within about a second, or an unlikely mix of actions.
- **`clears itself`:** it goes away with no action from the player. If it lasts as long as the player uses the feature, it `stays`.
- **`some players`:** only some screen sizes, or only people using a keyboard or a screen reader. If neither the card nor the cause limits it, use `everyone`.
- If a card describes several problems or screens, answer for the worst one.

### 2.2 Bucket and order, worked out by the script

| | `on opening` | `using a feature` | `unusual steps` |
| :--- | :--- | :--- | :--- |
| `blocked` | High | High | Medium |
| `looks wrong` | Medium | Medium | Low |
| `no visible effect` | Low | Low | Low |

Full order:
1. Bugs you marked **Fix soon** first, and **Drop** last, as today
2. Bucket
3. Question 1, then 2, 3 and 4, worst answer first
4. Exact ties only: Must-Fix, then the oldest, then card id

A bug whose rating Vijay changed (*"that's Low"*) moves to that bucket, and is placed inside it by the same rules.

### 2.3 The answers live on the card
One line under `Source:`, filled in by whoever writes the card:

```markdown
- **Player impact:** blocked · on opening · stays · some players
```
- Cards about the same moment on the same screen add ` · with <card-id>`. This also affects the order, so it can't be left to each sweep.
- A card that only changes tests, docs or code structure says `not a bug`.
- Feature and `Process / Tooling` specs leave the line out.

**In a sweep:** the script reads the line, and the agent no longer rates the bug. The agent still writes "where" and "what the player sees" for new and changed cards; neither affects the order.

**A card without a valid line** still shows up. The agent answers the four questions for that sweep, the answers are saved in `SWEEP.md`, and the list says how many cards have no line. The sweep never edits a card. Once the card has its own line, that line wins.

### 2.4 What changes in `SWEEP.md`
It keeps Vijay's decisions, plus the sentences agents would otherwise write again. No `SWEEP.md` has been saved yet, so there is nothing to convert.

| Column | Holds |
| :--- | :--- |
| Card | Card id |
| Player impact | The four answers, only for a card without its own line |
| Your rating | The bucket Vijay set, with his reason; otherwise empty |
| Where, What the player sees | As today |
| Answer | Fix soon, Later or Drop, with its date, as today |
| Card version | As today |

"Why High" on each bug is now written by the script from the four answers, plus Vijay's reason if he set the rating. All of today's checks for a damaged file stay.

### 2.5 The 24 open cards
19 are bugs and 5 are not. Each gets its line once, in this build, after the wording test (§4, part A) and after Vijay has checked the list. Nothing else on a card changes, including its status and approval.

### 2.6 Files
| Repo | File | Change |
| :--- | :--- | :--- |
| agents | `skills/bug-sweep/references/player-impact.md` | New. The questions and meanings in §2.1, the only full copy |
| agents | `skills/bug-sweep/SKILL.md` | Steps 2–4: read the line; rate only cards without one |
| agents | `tools/bug-sweep.mjs`, `tools/bug-sweep.test.mjs` | Read the line, work out bucket and order, new `SWEEP.md` columns |
| agents | `skills/ship-build/SKILL.md` | Mode A step 2.3: new bug cards get the line. `check-feature` and `check-weekly` already follow this step |
| agents | `skills/ideate/references/fix-feature-spec.md` | One line: bug specs fill it in |
| agents | `skills/scaffold-project/templates/plans/fixes/FIX_TEMPLATE.md` | The line, with its allowed words |
| DeepForagers | `plans/fixes/FIX_TEMPLATE.md`, `plans/fixes/micro/README.md` | The line, with its allowed words |
| DeepForagers | `tests/standards-sync.test.ts` | Every open fix and micro card, except `Process / Tooling`, has a valid line; both templates show it |
| DeepForagers | 24 open cards | The line (§2.5) |

`scaffold-lifecycle-sync` is approved and also changes the scaffold's `FIX_TEMPLATE.md`. Whichever ships second merges the other's change and re-runs its tests.

### 2.7 Out of scope
- Showing the rating in `/project-summary`, or using it in `/build-batch`.
- Adding the line to shipped or abandoned cards.
- Points or weights.

## 3. Track Checklists
Track A: `N/A — no app change`. Track B: `N/A — no app change`.

### Track C — Process / Tooling
*Settled 2026-12-22 by Vijay's "Spec approved". Ticked when built.*
- [x] **Where it lives:** §2.6. DeepForagers is the home repo (day branch). agents merges into `main`, which makes it live for every agent and needs its own OK.
- [x] **Who runs it:** Vijay starts `/bug-sweep` by hand, in Claude or Antigravity. Any agent that writes a bug card fills in the line.
- [x] **What it can change:** a sweep still writes only `plans/fixes/SWEEP.md`, after a yes. The build itself adds one line to 24 cards.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` of the named commits in both repos. The extra line on a card does no harm if it stays. Delete a `SWEEP.md` saved in the new format: the old script stops on it.

## 4. Trial (expected results written before the build)

### Part A — Do two agents give the same answers?
Before any card gets its line, a fresh Claude agent and Antigravity each answer for all 24 cards, in their own clone. They get the cards and `player-impact.md`, but not this spec or each other's answers.

- **Pass:** the same 5 cards are `not a bug`, all 19 bugs land in the same bucket, and at most 2 bugs differ on question 3 or 4.
- **If not:** reword the question they disagreed on and repeat with fresh agents. After two rewordings, stop and let Vijay decide.
- **Then** Vijay checks the final list once, and the lines are written to the cards.

Claude's own answers from the ideation trial are the expected result. A different answer that both agents agree on is not a failure; it goes to Vijay with the final list.

| # | Bucket | Card | Expected answers |
| --: | :--- | :--- | :--- |
| 1 | High | `bubble-net-ch1-announce` | blocked · on opening · stays · everyone |
| 2 | High | `atlas-marker-badge-overlap` | blocked · on opening · stays · some players |
| 3 | High | `orca-scale-bar-dock` | blocked · on opening · stays · some players |
| 4 | High | `manta-lens-mobile-telemetry-overlap` | blocked · on opening · clears itself · some players |
| 5 | High | `barreleye-lens-compact` | blocked · using a feature · stays · some players · with `barreleye-dome-label-clearance` |
| 5 | High | `barreleye-dome-label-clearance` | blocked · using a feature · clears itself · everyone |
| 6 | High | `quick-tour-a11y-focus-trap` | blocked · using a feature · stays · some players |
| 7 | High | `gannet-landscape-telemetry-overlap` | blocked · using a feature · stays · some players |
| 8 | Medium | `parental-gate-popover-overlap` | blocked · unusual steps · stays · some players |
| 9 | Medium | `popover-stacking-esc-order` | looks wrong · using a feature · stays · everyone |
| 10 | Medium | `depth-preview-card-coverage` | looks wrong · using a feature · stays · some players |
| 11 | Low | `depth25d-all-chapters-test` | looks wrong · unusual steps · stays · everyone |
| 12 | Low | `quick-tour-overlay-guards` | looks wrong · unusual steps · stays · everyone |
| 13 | Low | `voice-off-card-clear-on-cancel` | looks wrong · unusual steps · clears itself · everyone |
| 14 | Low | `live-captions-voice-exit-sync` | looks wrong · unusual steps · clears itself · everyone |
| 15 | Low | `chapter-toast-instant-hide-on-voice` | looks wrong · unusual steps · clears itself · some players |
| 16 | Low | `settings-popover-locator-visibility` | no visible effect · using a feature · stays · some players |
| 17 | Low | `story-panel-off-landscape-guard` | no visible effect · unusual steps · stays · some players |
| 18 | Low | `autoplay-unlock-skip-mute-click` | no visible effect · unusual steps · clears itself · everyone |

`not a bug`: `dedupe-render-chrome`, `episode-cycle-key-docs`, `hud-panels-frame-dialog-query`, `hud-panels-preview-template-sync`, `live-captions-edge-unit-tests`.

### Part B — Does the sweep use them?
In a throwaway clone of the build branch, renamed to the day branch, following the new `SKILL.md`:

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | Two fresh agents each run `/bug-sweep` | The same cards in the same order, matching the list Vijay checked |
| 2 | Remove one card's line, commit, run again | The card is still listed, the agent answers for it, and the list says 1 card has no line |
| 3 | Misspell a word in a card's line | Treated as no line, and the message names the card and the word |
| 4 | *"that's Low"* on a High bug, save, run again | It is in Low, marked as set by Vijay, and stays there |
| 5 | Fix soon, Later and Drop, save, run again | First, hidden and counted, and last |
| 6 | `npm test` with a card's line missing | Fails and names the card |

**Real use:** in the next real sweep, both agents list the bugs in the same order.

## 5. Decision Log
| Date | Decision | Why / rejected |
| :--- | :--- | :--- |
| 2026-12-22 | Fix the order before saving a first sweep | Vijay: *"Yes, fix order first"*. Saving would have locked in ratings the agents disagreed on |
| 2026-12-22 | A defined order inside each bucket | Vijay: *"Even within the same bucket(high), we should define ordering"* |
| 2026-12-22 | Four questions with fixed answers; the script works out the bucket | Vijay: *"Draft the spec"*, in answer to this proposal. Rejected: only rewording High, Medium and Low, because the order inside a bucket would still be mostly age |
| 2026-12-22 | The answers live on the card | Vijay: *"Draft the spec"*, chosen over keeping them in `SWEEP.md`; earlier, *"adjust the skill as well bug data"*. This reverses `bug-sweep` §2.7, which ruled out a priority field on cards |
| 2026-12-22 | Compare the questions one by one, no points | Proposed by Claude: with points, two mild answers can outweigh one serious one, and nobody can see why |
| 2026-12-22 | One agent of each kind in part A | Proposed by Claude: the difference showed up between two agents |
| 2026-12-22 | `npm test` requires the line on open bug cards | Proposed by Claude: without a check, new cards will forget it |
| 2026-12-22 | The choices above marked "Proposed by Claude", the part A pass bar, and Vijay checking the final list once | Settled by Vijay's *"Spec approved"* |

| 2026-12-22 | Vijay picked this spec: *"bug-sweep-ordering"*, after `/build` | Starts phase 2a |
| 2026-12-22 | A rating can be undone (*"undo that rating"*) | Added while building: without it, a rating could be changed but never removed |
| 2026-12-22 | Part A, round 1 (guide at `agents@800a56c`): not passed. Same 5 `not a bug`; 2 bugs in different buckets (`quick-tour-a11y-focus-trap`, `quick-tour-overlay-guards`); 4 differ on question 3 or 4 (allowed: 2) | Fresh Claude agent against Antigravity, each with only the cards, the app's source and the guide |
| 2026-12-22 | Rewording 1 of 2: panels that can be closed, covered letters and hidden focus (question 1); default settings and what makes steps unusual (2); compare with the affected thing (3); only the screen and controls count (4); which card gets `with`; `not a bug` against `no visible effect` | Both raters named these sentences as unclear. Written as general rules, with no card named in the guide |

| 2026-12-22 | Part A, round 2 (guide at `agents@a51d1bf`): not passed. Same 5 `not a bug`; 2 bugs in different buckets (`live-captions-voice-exit-sync`, `parental-gate-popover-overlap`); 3 differ on question 4 (allowed: 2) | The first Claude set was thrown out: that agent had seen part of Antigravity's round 1 answers. It was redone by a separate `claude -p` process that got only the pack; its answers were copied by script from the table in its report, because it was not allowed to write the file |
| 2026-12-22 | Rewording 2 of 2: X-Ray is on by default; switching something during a voice question is unusual (question 2); an unfinished setup counts as `blocked` (1); question 4 goes by what the card says, not by searching the code | The setup rule keeps `parental-gate-popover-overlap` at Medium, as Vijay accepted for `bug-sweep`. No card is named in the guide |

| 2026-12-22 | Part A, round 3 (guide at `agents@6a697ca`): **passed**. Same 5 `not a bug`; all 19 bugs in the same bucket; 1 differs on question 4 (`voice-off-card-clear-on-cancel`) | A clean `claude -p` process against a new Antigravity chat; both reported seeing no earlier answers. The guide was reworded around these 24 cards, so this shows agreement on them, not on every future card |

| 2026-12-22 | The final list, and one line written to each of the 24 cards | Vijay: *"Yes, write them"*, shown the 18 stops in order. Three answers settled by Claude and shown to him, none changing a bucket: `atlas-marker-badge-overlap` `some players` (the name is only covered on landscape phones), `manta-lens-mobile-telemetry-overlap` `on opening` (the code draws the lens with X-Ray on or off), `voice-off-card-clear-on-cancel` `everyone` |

| 2026-12-22 | Review by Antigravity | Vijay: *"Antigravity"* |
| 2026-12-22 | After the review: the repo test accepts the same lines and tools as the script (S1); the list says when a card that stopped being a bug had an answer or a rating (S2); tests added for paths that had none (S3); a self-link in `SWEEP.md` is refused (N1) | All reproduced first. No bucket or order changed |

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/*.test.mjs` (agents) | PASS | 2026-12-22 | 154/154 at `agents@2f894c0`, 35 of them for `bug-sweep` |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-22 | 639/639 at `37ee338` |
| Trial (§4; replaces the browser check and `/check-ui`) | PASS | 2026-12-22 | **Repeated by Antigravity** at `2242239`, `agents@2f894c0`: its own sweep, run before reading the spec, gave the same 18 stops, and all 6 part B cases matched. **Builder:** at `37ee338`, `agents@2f894c0` (the build commits, squashed with no file changed). **Part A:** passed in round 3 (§5). **Part B**, in clones on a branch named `20261222`: (1) two clean `claude -p` agents ran `/bug-sweep`: the same 19 cards in the same order, equal to the list Vijay approved, and neither rated a card; both were Claude. (2) line removed: listed, 1 card without a line. (3) `bloked`: treated as no line, card and word named. (4) High rated Low: in Low, `rated by you`, kept after the card changed. (5) Fix soon first, Later hidden and counted, Drop last. (6) `npm test` check fails and names `orca-scale-bar-dock`. Command: `bug-sweep.mjs --json`, then `--judged … --cards …` |
| Local checkpoint commit (`fix(bug-sweep-ordering): implemented`) | Done | 2026-12-22 | `37ee338`, `agents@2f894c0`; clean tree |
| `/check-code 20261222` | PASS | 2026-12-22 | Antigravity, adversarial. Reviewed `2242239`, `agents@2f894c0`; Must-Fix: 0; S1–S3 and N1 fixed at `80fb9d7`, `agents@edfc80d`, checked by the builder only: 155/155 and 639/639, trial lists unchanged; deferred: none |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-22 | |
