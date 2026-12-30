# DeepForagers — On-Canvas Callouts, Organ Pills & Telemetry Messaging Spec

> **Status:** Active Standard
> **Scope:** All on-canvas text, pills, leader lines, badges, and telemetry widgets rendered in `ts/render/divers.ts`, `ts/render/episodes.ts`, and `ts/renderer.ts`.
> **Companion Spec:** [x-ray-spec.md](./x-ray-spec.md) (Radiographic X-Ray visual & anatomical layers).

---

## 1. Core Principle: One Voice, Four Distinct Tiers

The HTML **Story Dock** at the bottom of the screen owns narrative sentences and full explanations. On-canvas messaging exists strictly to **ground eyes on the live physics and anatomy** without cluttering the creature or duplicating the narration.

Every on-canvas message MUST belong to one of the **4 canonical tiers** below — never invent ad-hoc floating prose banners (`13px system-ui`, unbordered yellow text, or unboxed floating telemetry):

| Tier | Purpose | Canonical Helper | Typography & Style | Connection to Subject |
| :--- | :--- | :--- | :--- | :--- |
| **1. Organ / X-Ray Pills** | Fixed-text anatomical callouts (`Car-Sized Heart`, `Oily Liver (No Lungs)`, `Rete Mirabile • Traps Heat`; live numbers live in panels at `≤ 2 Hz`) | `renderLabelPills()` (`divers.ts`) / `drawXrayOrganPills()` (`episodesShared.ts`) → `SceneLabelManager` (`sceneLabels.ts`) | `xrayPillMetrics()`: `700 12px Nunito, sans-serif`, `22 px` height, `11 px` radius on desktop/tablet (`W > 640`); `700 11.5px Nunito, sans-serif`, `20 px` height, `10 px` radius on mobile (`W ≤ 640`); dark-navy pill (`rgba(4, 12, 28, 0.84)`), `1 px` organ-color border, `#f8fbff` text | Required: `1.15 px` `[3, 3.5]` dashed leader (`${color}99`) + `2.5 px` pinpoint dot directly on the organ |
| **2. Environmental / Physics Callouts** | Labeling non-organ scene features (halocline, brine rim, bow wave, krill swarm) | `drawDottedCalloutLeader()` (`episodes.ts`) | Same dark-navy pill / `Nunito` typography anchored in quiet water margins | Required: dotted leader (`[3, 4]`) + `3.2 px` anchor dot so text never covers live actors |
| **3. Splash Messages (Pop-ups & Banners)** | Important hero cues, `DANGER!`, and key story beats (`GILLS SHUT!`, `WHOOSH!`, `HYPNOTIZED!`, `INK DECOY!`, `Salt shock!`, `JOLT!`, `STOLEN COPEPOD!`) — **not** animal names (those use Tier 3b below) and **not** counted toward the 4-label cap | `OceanRenderer._drawPopups()` / `drawFrameSplash()` (`episodesShared.ts`) / `PhoneSplashes` (`phoneSplash.ts`) | Bundled **`Chewy`** (`400 32px` desktop & sideways phone / `22px` upright phone, Apache 2.0, auto-fit to `W − 36px` on desktop or `W / 2 − 72px` down to `22px` on sideways phones), tilted `4°` up-right, vertical gradient `#6fdcee → #2fb4e6 → #4a74e0`, `#071a33` edge & shadow, `3.0 s` lifetime each, up to **2 active** on desktop & tablet (3rd queues until a slot frees; warns in console if dropped or blocked), **1 active** on phones, no bounce under `prefers-reduced-motion` | Desktop & tablet: centered below top HUD (`topInset + 36px + fontPx * 0.6 + tiltRise`, min `150 px`, slot 0) and `130 px` up from bottom (slot 1); skipped with `console.warn` if both busy. Phones (`isUprightPhone` / `isLandscapePhone`): **one splash word at a time**, drawn after labels and cards — dives always at bottom right; stories keep their chosen corner, using the other corner if a label or card occupies it when the word appears and holding that position until gone. A new word replaces the active one immediately once it has shown for at least `1 s` (earlier arrivals wait in a queue and then show for their full `3.0 s` on `PhoneSplashes`' own clock; chapter jumps clear the active word). Upright: bottom right `200 px` up / top left `350 px` down (`24 px` side margin); sideways: bottom right `100 px` up (`72 px` right margin) / top left `100 px` down (`24 px` left margin). Story/danger splashes with a target also show a wordless `#46c8f5` dotted circle (`50%` opaque, `1.6 px`, `[1.5, 4]`) while on screen. Mode / Playback Signs (`1.0× REAL SPEED`, `↺ REWIND`, `↺ SLOW-MO REPLAY`, `⏩ Time-lapse: days`, Swordfish cold/warm-eye view) use `drawReplayPill()` at bottom-center `100 px` above the bottom (lifting `8 px` above any open Story Panel; above the animal where one on a low seabed fills that place), uncounted |
| **3b. Animal Highlight Names** | Encounter names for passing wildlife in dives (`Sleeping seal!`, `Dumbo octopus!`, `Yeti crab!`, etc.) and curated plain animal names in stories (`ts/sim/episodeAnimalNames.ts`, e.g. `Lanternfish`, `Sleeping sperm whale`) — **not** in the splash, **not** counted toward the 4-label cap | `drawAnimalNames()` (`ts/render/animalNames.ts`) / `ts/sim/animalNames.ts` / `ts/sim/episodeAnimalNames.ts` | Bundled **`Chewy`**, upright & static (no tilt/bounce), splash gradient + `3 px` `#071a33` edge: `18 px` desktop/tablet, `16 px` phones; `3.5 s` (`0.2 s` in, `0.35 s` out), `3 s` cooldown after disappearing, `0.5 s` quiet gap after a spotlight ends, max **1 active** (dives: rarest first; stories with a list: fixed `ep.elapsed` windows, once per animal per story, screen-size rules; never cuts off an active name; hidden during X-Ray zoom or any active spotlight) | Centred `8 px` above a static dotted `#46c8f5` circle (`50%` opaque, `1.6 px`, `[1.5, 4]`, radius `max(24, (size + 8) * scale)`) following the animal's 2.5D drawn position and scale. Triggered across a wider near-screen range than physical encounters (sound/sparkles/startle keep encounter distance). Falls back below the circle if HUD/labels occupy above; waits if both blocked; side stays locked once shown. Hidden during X-Ray inspect zoom; suppressed when the animal starts a spotlight |
| **4. Persistent Telemetry Cards** | Episode-specific live story clocks (Body Heat Thermometer, Eye vs. Water Temperature) | Dedicated side-card renderer | Rounded glass card (`14 px` radius, `rgba(4, 12, 28, 0.78)`), `Outfit` / `Nunito` labels | Docked cleanly on the right edge (card rect passed as a pill `exclusions` entry); never floats over the hero or under HTML HUD cards |

---

## 2. Viewport Safe-Zone & Collision Contract

Throughout this standard, "the screen" means `#app`, which ends above the phone's system bar (`--sys-bar`).

The canvas is full-viewport and the HTML HUD floats on top of it. Its size is **not constant**: the Story card's height changes per chapter and per viewport (measured 2026-12-03: `141–190 px` tall at `1280×800`, `244–379 px` at `390×844`, `205 px` at `768×1024`), the mobile telemetry bar ends at `y = 104`, and the mission / expedition cards (rare episodes) or left/right telemetry columns (Hero Divers) cover only part of the height. Pills are therefore clamped against the **live HUD**, not fixed constants.

```mermaid
flowchart TB
    TOP["Top Chrome Inset (live)\n.top-bar / #mobile-telemetry-bar / .zone-pill bottom edge"]
    STAGE["Pill Safe Band\nbox y ∈ [topInset + 8, H − bottomInset − 8]\nx ∈ [10 + bw/2, W − rightMargin − bw/2]"]
    OBST["Partial-Height Obstacles (live + Tier 4)\n.hud-left / .hud-right cards, .gemini-fab,\nepisode Tier 4 card rects — pills pushed out by ≥ 8 px"]
    BOT["Story Card Inset (live)\nH − .story-card top edge"]

    TOP --- STAGE
    STAGE --- OBST
    STAGE --- BOT
```

### Live HUD layout

- The UI layer (`measureHudLayout()` / `HudLayoutObserver` in `ts/ui/controllers.ts`, wired in `ts/app.ts`) measures the **visible** HUD into a plain `HudLayout` (`topInset`, `bottomInset`, `obstacles`, `viewportW/H`; see `ts/render/hudLayout.ts`) on resize, HUD element resize, `#app` state-class changes (cinema, Gemini drawer, rare episode, onboarding, and `globe-compact` / `mission-compact` / `depth-compact` / `vitals-compact` for shrinking HUD panels) and once transitions settle (`420 ms`, keeping the strict union throughout so pills move at most once per `280 ms` shrink/expand). Elements faded to `opacity ≤ 0.05` (cinema mode) no longer count.
- The renderer exposes it as `rctx.hudLayout` on both the Diver and Episode render contexts; no DOM is read in the 60 FPS loop.
- **Story Panel off** (`#app.story-panel-off`, default on all screens; all sizes except landscape phones, which already work this way): `bottomInset = 24`; Kame (`#btn-story-archive`), the chapter circle (`#chapter-circle`), a visible `#chapter-toast` and an open `#voice-qa-panel` become obstacles instead of `.story-card`. Tier 4 cards must not sit under Kame or the chapter circle.
- **Fallback** (no layout yet, or measured at a different viewport size): `topInset = 104`, `bottomInset = 190` when `W > 768`, `380` when `W ≤ 768`.

### Mandatory Layout Rules
1. **HUD Exclusion Clamping:** Every Tier 1 pill MUST go through the shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`) — directly via `drawXrayOrganPills()` (`episodesShared.ts`) or via `renderLabelPills()` (`divers.ts`). The pill **box** stays inside `[topInset + 8, H − bottomInset − 8]` and `x ∈ [10 + bw / 2, W − rightMargin − bw / 2]`, and is pushed out of every obstacle rect by `≥ 8 px` (shortest in-band move; ties: below, above, left, right). Tier 2–3 callouts, badges, and transient popups MUST also stay clear of the same live HUD, and transient popups route clear of placed Tier 1 organ pill rects.
2. **Tier 4 Card Clearance by Rect, not Strip:** An episode that draws a Tier 4 side card exports a pure `<episode>…Rect(w, h)` geometry helper used both to draw the card and as `exclusions: [rect]` for `drawXrayOrganPills()`. Do **not** reserve a full-height `rightMargin` strip for a card (on a `390 px` phone a `156 px` strip takes 40 % of the width). `rightMargin` remains only for true full-height right-edge content. On compact viewports (`isCompactCanvas(W)`, `W ≤ 640`) a Tier 4 card may get smaller, but its type never goes below its desktop size: it drops rows that the phone HUD already shows instead (plans/fixes/shipped/xray-pill-followup). On upright phones the card starts small at `UPRIGHT_PHONE_PANEL_TOP_PX` (`120 px`, `16 px` below the mobile telemetry bar that ends at `104 px`): add the story to `ts/render/sideCards.ts` (its full rect and the numbers that stay), draw through `drawSideCard()`, and pass `sideCardRect(ep, w, h)` as the exclusion.
3. **Deterministic Vertical Anti-Overlap (all pills):** `layoutXrayOrganPills()` enforces `≥ 26 px` desktop (`W > 640`) / `≥ 24 px` mobile (`W ≤ 640`) centre-to-centre spacing (`xrayPillMetrics(W).minVerticalGap`) whenever horizontal spans overlap — including Hero Diver pills. When one pill is pinned at a band edge its partner takes the whole push; HUD clearance is re-applied after every pass. If two pills still overlap because there is no room to stack them, one moves to the nearest free spot, sideways included.
4. **Never Under HUD:** If the safe band collapses (`H − bottomInset − topInset` too small, e.g. a short landscape phone), no pills are drawn. On landscape phones a pill that the open conversation panel would part from its organ (`HudLayout.voicePanel`) is left out until the panel closes. Pills are never drawn under HUD chrome as a fallback. A spotlight badge with no free spot is left out too; its ring stays.
5. **Always Upright:** Organ pills MUST remain horizontal (`0°` rotation) in viewport space even when the animal pitches vertically or flips direction (`facing < 0` / `dirScale < 0`).

---

## 3. Copy & Typography Rules

1. **Bundled Fonts Only:** Always use **`Nunito`** (pills, readouts, body labels; `fonts/nunito-latin.woff2`), **`Outfit`** (headers, telemetry titles, map labels; `fonts/outfit-latin.woff2`), or **`Chewy`** (unified splash messages; `fonts/chewy-latin.woff2`, Apache License 2.0) — preloaded at boot because canvas text never triggers a webfont download. Never use raw `system-ui` or unbundled fonts (e.g. Fredoka) for canvas pills or splash messages.
2. **Brevity (`≤ 32` characters per pill):**
   - ✅ Good: `♥ 32 bpm`, `Vessels: Constricted • Saving Heat`, `Eye Heater • 22°C (+15°C)`
   - ❌ Avoid: `"Diving into colder water • eye heater switching on"` (belongs in the Story Dock narration, not floating on the canvas!).
3. **No Duplicate X-Ray Explainer Banners:** When X-Ray (`X`) is enabled, Tier 1 dotted organ pills are the **sole** anatomical explanation around the creature. Do not add a second floating yellow/amber prose banner summarizing the same physiology.
4. **Live Telemetry Formatting:** Continuously changing numbers live **only in panels** (left card, side cards, mobile dive panels) and update at **`≤ 2 Hz`** (`ts/ui/panelCadence.ts`), flushing immediately on discrete word/status changes, `PK` peak locks, and chapter switches. On-canvas labels stay static (rare single fixed-text switch per chapter with `≥ 3 s` age floor and `0.5 s` cross-fade).
5. **Color-Coded Meaning:** A pill's `1 px` border, dashed leader, and pinpoint dot MUST match the exact canonical organ color defined in [x-ray-spec.md](./x-ray-spec.md#33-functional-organ-color-grammar-layer-4) (e.g., `#ff5c7c` heart, `#ff9ab6` lungs, `#5ce1ff` / `#fb7185` vasoconstriction, `#fde047` thermal heater, `#38bdf8` cold gills, `#e2f4ff` bone).

---

## 4. Pre-Ship Canvas Messaging Checklist

Before shipping any new Hero Diver or Rare Ocean Episode, verify:

- [ ] **Shared helper used:** All X-Ray organ labels render through `renderLabelPills()` (`divers.ts`) or `drawXrayOrganPills()` (`episodes.ts`).
- [ ] **Zero ad-hoc X-Ray banners:** No unbordered `system-ui` floating boxes or unboxed floating vitals (`♥ bpm`) next to the creature.
- [ ] **Zero Story Dock duplication:** On-canvas pills stay concise (`≤ 32` chars) and complement rather than repeat the bottom caption.
- [ ] **Safe margins verified:** Tested at desktop (`1280×800`), tablet (`768×1024`) and mobile (`390×844`), **in every chapter** (the Story card height changes with the text) — pills clear the top chrome, the Story card, the mission/expedition cards or Hero Diver side columns, and any Tier 4 card, with zero overlap.
- [ ] **Tier 4 rect helper:** Any new side card exports a `…Rect(w, h)` helper and passes it as `exclusions` (no full-height `rightMargin`).
- [ ] **Unit-tested layout invariants:** Pure pill-layout invariants remain green in `tests/sim-*.test.ts`.
