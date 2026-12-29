# Feature Spec: Highlight the animal together with its splash word (`splash-animal-highlight`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-29 | Vijay: *"spec approved"* · committed `spec(splash-animal-highlight): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* (build after bug `0740` / `splash-one-at-a-time` lands on `20261229-feature`) |
| 2b — Checkpoint & Review | Pending | | Commit (`feat(splash-animal-highlight): implemented`): |
| Archived | Pending | | Trigger: *"Verified, archive it"* |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
- **Source:** Vijay, 2026-12-29 (from his Sperm Whale sideways-phone video: *"we need to revisit the splash. especially when it talks about animals... it is hard to know where to look for them. may be we can highlight the animal along with the splash message"*)
- **Dependency:** Build after bug `0740` (`plans/fixes/splash-one-at-a-time`, approved, not fixed yet) — both touch `ts/render/phoneSplash.ts` on `20261229-feature`.

## 1. Problem & Root Cause
When a splash word names a creature or target (e.g. `"Sleeping seal!"` in the Sperm Whale dive on a sideways phone), the word sits far from the animal — in a free corner on phones (since `splash-word-free-corner`) or centered at the top on desktop/tablet. The viewer has to hunt for what the word refers to.

What happens in the code today:
- **Short-lived ring:** When the hero nears a creature, `ts/sim/wildlife.ts:126` sets `c.flashTimer = 1.0`, which decays at `dt * 1.4` (`ts/sim/wildlife.ts:114`) — vanishing in **~0.7 s** while the splash word stays on screen for **3.0 s** (`SPLASH_LIFETIME_SEC`).
- **No link from splash to subject:** `addPopup()` in `ts/sim/runtime.ts:550` stores only frozen `(x, depth)` coordinates, not a live creature `uid` or target anchor, so nothing can track a moving animal for the full life of the word.
- **No off-screen gate:** `ts/sim/wildlife.ts:120-124` triggers popups by raw distance (`maxDx = 320 px` for sperm whales, `220 px` for jellies/comb jellies, `195 px` for others), which can fire for a creature outside a `390 px` upright phone viewport.
- **Story words drawn directly:** Many episode splashes (e.g. `"HYPNOTIZED!"`, `"INK DECOY!"`, `"Salt shock!"`) are drawn via `drawCuttlefishKineticBadge()` (`ts/render/episodesShared.ts:869`) with no shared target-highlight hook.

## 2. Proposed Fix & Files Touched
### Settled Design (Decision Log)
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-29 | **Look (Q1):** Thin **dotted** circle (`~1–1.2 px`, `setLineDash([1.5, 3.5])`, `lineCap = 'round'`), splash cyan-blue `#46c8f5` at **20% opaque (`0.20` alpha)**, shown for the **full life of the active splash word** (no 0.7 s decay). | Stronger thick glow ring; expanding pulse ring; thin leader line from word to animal; dashed `4 4`; `0.80` / `0.50` alpha | Vijay's pick after viewing inline visual mocks: delicate, matches the visible splash gradient color, doesn't cross X-Ray labels or clutter the ocean. *(Check visibility on sunlit scenes & phone screens during `/check-ui`.)* |
| 2026-12-29 | **Scope (Q2):** Non-hero animals (`"Sleeping seal!"`, `"Krill swarm"`, `"Penguins!"`, etc.) **and** story targets (`"HYPNOTIZED!"` crab, `"Salt shock!"` squid/shrimp, `"INK DECOY!"`, etc.). **Exclude** hero cues (`"WHOOSH!"`, `"GILLS SHUT!"`, `"SPLASH!"`). | Hero action/body cues | Vijay: *"anything that points to something"* — *"B. not so much. C. Yes (it points to something)"*. |
| 2026-12-29 | **Screens (Q3):** **All screens** (phones, tablets, desktop). | Phones only | Consistent across viewports; desktop/tablet splashes sit centered at the top, still far from animals. |
| 2026-12-29 | **Swarms & off-screen (Q4):** For groups/swarms, one dotted circle around the **lead animal** (`creatureUid`). **At trigger time:** do not fire a splash for a creature/target that is off-screen. **While showing:** if it swims off-screen later, let the word finish reading and **hide the ring**. | Whole-swarm cluster circle; edge chevron arrow; clipping word mid-read | Simpler tracking via `creatureUid`, clean canvas without edge clutter, avoids cutting off a word mid-read. |
| 2026-12-29 | **Reduced motion (Q5):** Completely **static** dotted circle (no dash crawl, bounce, or pulse). | Animated marching dots | Matches the calm, steady visual picked in Q1. |
| 2026-12-29 | **Follow-up parked separately:** Idea 2 (splash words for the 7 stories without any: Brinicle, Bubble Net, DVM, Hydrothermal Vents, Manta, Orca, Whale Fall) logged as a backlog item in `plans/features/ideas.md`. | Bundling Idea 2 into this spec | Keeps this spec small and focused. |

### Concrete Plan
1. **Optional live highlight target on `PopupCallout` (`ts/types.ts`, `ts/sim/runtime.ts`):**
   - Add optional `target?: { kind: 'creature'; creatureUid: number; radiusPadPx?: number } | { kind: 'point'; x: number; depth: number; radiusPx: number }` to `PopupCallout` (and optional `target` param on `addPopup()`).
   - Keep `addPopup()` backward-compatible: callers that omit `target` (hero cues like `"WHOOSH!"`, `"SPLASH!"`, `"GILLS SHUT!"`) spawn no ring.
2. **Off-screen trigger check (`ts/sim/wildlife.ts`, `ts/sim/episodeUpdate.ts`):**
   - Before spawning a non-hero animal or story-target splash, check whether the anchor is currently inside the visible canvas viewport (using current camera/viewport bounds from state/env; fallback allow if viewport dimensions aren't supplied in headless tests).
   - Populate `target: { kind: 'creature', creatureUid: c.uid }` on non-hero wildlife popups in `ts/sim/wildlife.ts` (including swarms like krill, penguins, crabeater seals → tracks the lead creature `c.uid`).
3. **Render the thin dotted circle (`ts/render/creatures.ts`, `ts/render/phoneSplash.ts`, `ts/render/episodesShared.ts`):**
   - Draw only for splash words that are **currently visible** on screen (on phones, respect `splash-one-at-a-time`'s active slot — never draw a ring for a word still waiting in the queue).
   - Use one shared pure helper (e.g. `drawSplashTargetRing(ctx, sx, sy, radiusPx, alpha)` in `ts/render/episodesShared.ts`):
     - `ctx.strokeStyle = 'rgba(70, 200, 245, 0.20)'` (scaled cleanly by the word's `fadeOut` at the end of its 3 s life)
     - `ctx.lineWidth = 1.2`, `ctx.lineCap = 'round'`, `ctx.setLineDash([1.5, 3.5])`
     - Completely static (`prefers-reduced-motion` needs zero extra animation code).
     - Skip drawing if `(sx, sy)` is off-screen.
   - Replace or suppress the old `0.7 s` `flashTimer` ring in `ts/render/creatures.ts:2585-2591` when a creature already has an active splash-linked dotted ring so two rings never stack on top of each other.
   - Wire episode story-target splashes (`HYPNOTIZED!`, `INK DECOY!`, `Salt shock!`, `JOLT!`, `STOLEN COPEPOD!`, etc.) to pass their target anchor to `drawSplashTargetRing()`.
4. **Standards sync:** Update `rules/standards/canvas-callouts-spec.md` §1 row 3 (one sentence describing the optional thin dotted target ring).
5. **Unit tests:** Add `tests/splash-animal-highlight.test.ts` testing:
   - `addPopup()` attaches `target` when supplied and omits it for hero cues.
   - Off-screen trigger check suppresses spawning when the creature lies outside the viewport bounds.
   - Active-only matching helper returns a ring only for the visible word (not queued words) and hides it once the target moves off-screen.

### Files Touched
- `ts/types.ts` (`PopupCallout.target` optional field)
- `ts/sim/runtime.ts` (`addPopup()` optional `target`)
- `ts/sim/wildlife.ts` (viewport check + `creatureUid` target for non-hero wildlife popups)
- `ts/sim/episodeUpdate.ts` (story-target popup anchors)
- `ts/render/episodesShared.ts` (`drawSplashTargetRing()` shared helper + story-target ring calls)
- `ts/render/creatures.ts` (avoid double ring with `flashTimer`)
- `ts/render/phoneSplash.ts` (after bug `0740`: expose/drive ring only for the currently displayed word on phones)
- `ts/renderer.ts` (draw target rings for active desktop/tablet popups)
- `rules/standards/canvas-callouts-spec.md` (§1 row 3 doc update)
- `tests/splash-animal-highlight.test.ts` (new unit tests)

## What this change can break
- **Stories:** All 8 dives (non-hero wildlife encounters: `"Sleeping seal!"`, `"Krill swarm"`, `"Penguins!"`, `"Orca nearby!"`, `"Icefish!"`, `"Leopard seal!"`, `"Crabeater seals!"`, `"Bottlenose whale!"`, `"Sea spider!"`, `"Burglar alarm!"`, `"Comb jelly!"`) and episodes with target-pointing splashes (`cuttlefish_hypnosis`, `brine_pool`, `humboldt_squid`, etc.).
- **Elsewhere:** `ts/render/episodesShared.ts` and `ts/render/phoneSplash.ts` (shared splash drawing across phones, tablets, desktop). Hero cues (`"WHOOSH!"`, `"GILLS SHUT!"`, `"SPLASH!"`) must stay ring-free.
- **Sound and smoothness:** No sound, narration, or timing changes. Only one extra `ctx.arc()` stroke while a target-linked splash is visible (negligible cost).

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — purely visual canvas/simulation splash annotation; no routing, history, focus, or persistent state changes.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:**
  - `canvas-callouts-spec.md`: Matches the visible `Chewy` splash cyan-blue gradient (`#46c8f5`); delicate `1.2 px` dotted ring never covers Tier 1 organ pills or Story Dock; static under `prefers-reduced-motion`; §1 row 3 updated in the same change.
  - `dimensional-rendering-spec.md` / `x-ray-spec.md`: Ring sits cleanly in viewport space around the creature silhouette without altering X-Ray skin fade (`1 - 0.74 * xa`) or Tier A/B/C shading.
  - `episode-pacing-and-continuity-spec.md` / `episode-soundscape-spec.md`: No narration timing, chapter duration, or audio changes.
- [ ] **Factual claims & telemetry:** N/A — no copy or factual numbers changed.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800`, `390×844`, `844×390`) | | | Verify Sperm Whale dive (`"Sleeping seal!"`) + sunlit & dark scenes for `0.20` alpha legibility; verify hero cues have no ring; verify no double ring with `flashTimer` |
| Local checkpoint commit (`feat(splash-animal-highlight): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/features/splash-animal-highlight` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS` |
| `/check-ui plans/features/splash-animal-highlight <base-branch> <url>` | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
