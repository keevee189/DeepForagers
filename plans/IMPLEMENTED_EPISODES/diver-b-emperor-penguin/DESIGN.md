# Design Document — Hero Forager B: Emperor Penguin (*Aptenodytes forsteri*)

> **Idea ID:** `diver-b-emperor-penguin`  
> **Status:** `Implemented` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Hero Forager Expansion (Polar Avian Deep Diver)  
> **Interactive Visual Storyboard:** [preview.html](./preview.html)  
> **Backlog Reference:** [ideas.md — Candidate B](../ideas.md)

---

## 1. Scientific & First-Principles Audit
- **Depth, Pressure & Endurance**:
  - Dives to **`565 m` (`57 atm`)** for **`25+ minutes`** beneath Antarctic fast ice—far deeper and longer than any other diving bird.
  - Extreme avian hypoxia tolerance: ultra-high-affinity **hemoglobin + myoglobin** sustains active under-ice foraging down to arterial oxygen tensions of **`~12 mmHg`** (lethal in seconds to humans), paired with profound diving **bradycardia (`~15 bpm`)** during deep plunges.
- **Avian Oxygen Partitioning (`45% / 30% / 25%`)**:
  - Unlike marine mammals that exhale before diving to limit nitrogen uptake, Emperor Penguins **inhale before plunging** (`exhalesBeforeDive: false`):
    1. **Rigid Parabronchial Lungs + Compressible Air Sacs (`~45%` O₂)**: Air sacs compress safely under hydrostatic pressure while rigid, flow-through parabronchial lungs maintain steady gas exchange.
    2. **High-Affinity Hemoglobin Blood (`~30%` O₂)**: High hematocrit and elevated oxygen affinity extract nearly every molecule from the air sacs.
    3. **Crimson Pectoral Flight Keel (`~25%` O₂)**: Dense myoglobin packs the massive wing-propulsion muscles, powering steep underwater flight even when peripheral blood flow is throttled.
- **Flattened-Cornea Underwater Vision (`senseLabel.icon: 'vision'`)**:
  - Rather than echolocation (`sonar`) or tactile `whiskers`, Emperor Penguins rely on a **flattened cornea** and powerful ciliary lens accommodation that focuses sharply in both polar air and `500 m` dim blue water.
- **Micro-Bubble Drag Reduction (Davenport et al., 2011)**:
  - Before diving, tightly interlocked feathers trap a compressed **plumage air-coat**. During high-speed chases and the final **`45 m → 0 m`** ascent, the penguin flushes millions of microscopic air bubbles from its plumage.
  - This micro-bubble boundary layer slashes skin-friction drag, **doubling burst speed (`2×`)** so the bird can outpace ambushing **Leopard Seals** and rocket **`+2 m`** vertically onto the thick fast-ice shelf.
- **Ice-Shelf Microsleeps (`Sleep Dive`, Libourel et al., 2023)**:
  - Penguins never sleep deep underwater; instead, `Sleep Dive` models real avian **4-second microsleeps** right atop the glowing snow-covered fast-ice shelf (alternating pulsing `z z z` rest with alert eye-blink glances) while a Leopard Seal patrols beneath the ice ceiling.

---

## 2. Visual System & Avian X-Ray (`X`) Showcase

| Layer | Visual Styling | Teaching Payoff |
| :--- | :--- | :--- |
| **Anatomical Silhouette & Kinematics** | Sleek obsidian-black back `#0f172a`, bright snow-white belly `#f8fafc`, warm golden-amber ear & upper-chest gradient `#f59e0b`, sharp dark beak with orange lower-mandible stripe; rapid stiff-wing figure-8 underwater flight | Agile, torpedo-shaped avian scale contrast against 45-ton whales |
| **Snow-Covered Fast-Ice Stage** | Sculpted Antarctic fast-ice shelves (`hasFastIceCeiling: true`) flanking a glowing turquoise breathing/launch opening (`0 m`) with drifting polar snow puffs on plunge & belly-slide landing | Turns the surface ice shelf into an active physical bookend |
| **Micro-Bubble Twin Ribbons** | Dense twin streams of shimmering silver-cyan micro-bubbles `#e0f2fe` trailing off the feathers during high-speed pursuit and `45 m → 0 m` ascent boost | Signature hydrodynamic drag-reduction spectacle |
| **Leopard Seal Patrol & Dodge** | Sleek spotted pack-ice predator swooping out from beneath the left ice edge near `~45 m` on ascent, triggering the penguin's `2×` Micro-Bubble Turbo Boost | Gives kids an intuitive, thrilling *why* behind the physics boost |
| **X-Ray (`X`) — Plumage Air-Coat** | Dashed glowing cyan boundary jacket (`#38e8ff`) around the feathers that **visibly shrinks & depletes** as micro-bubbles flush outward during sprints/ascent | Makes boundary-layer lubrication and finite trapped air visible |
| **X-Ray (`X`) — Air Sacs + Rigid Lungs (`45%`)** | Sky-blue compressible thoracic/abdominal air sacs compressing against rigid dorsal parabronchial lungs with depth (`75–565 m`) | Contrasts avian air-sac compression vs. mammalian alveolar collapse |
| **X-Ray (`X`) — Pectoral Flight Keel (`25%`)** | Deep-crimson myoglobin-rich flight muscle mass (`#f43f5e`) shifting from bright oxymyoglobin to plum as O₂ burns down | Connects muscle oxygen reserve directly to wing propulsion |
| **X-Ray (`X`) — `15 bpm` Bradycardia Heart (`30%`)** | Pulsing crimson heart with live `bpm` drop and `12 mmHg` hypoxia-tolerance callout | Shows extreme avian cardiovascular conservation |

---

## 3. Dive-Loop & Mode Architecture

```mermaid
stateDiagram-v2
    [*] --> IceShelfStand: 0 m (Stand Upright on Snow Shelf)
    IceShelfStand --> PlungeArc: Inhale + Compress Plumage Air-Coat
    PlungeArc --> WingDescent: Head-First Arc into Ice Opening + Splash
    WingDescent --> UnderIceHunt: Stiff-Wing Glide (Typical 100-260 m | Deep 565 m)
    UnderIceHunt --> AscentApproach: Prey Secured -> Climb Toward Ice Light
    AscentApproach --> LeopardSealDodge: ~45 m (Leopard Seal Swoops from Ice Edge)
    LeopardSealDodge --> MicroBubbleBoost: Flush Plumage Air -> 2x Burst Speed + Fizz SFX
    MicroBubbleBoost --> BallisticRocket: Rocket +2 m Above Ice Opening
    BallisticRocket --> BellySlide: Land on Snow Shelf + Belly-Toboggan Slide
    BellySlide --> UprightComplete: Pop Upright on Ice Shelf (Complete)

    state "Sleep Dive (Ice-Shelf Micro-Naps)" as SleepMode {
        [*] --> ShelfMicroSleep: Rest on Snow Shelf beside Opening
        ShelfMicroSleep --> AlertGlance: 4 s Microsleep ('z z z')
        AlertGlance --> ShelfMicroSleep: Quick Blink Watch (Leopard Seal Patrols Below)
    }
```

| Profile Pill | Depth & Pressure | Target Prey / Behavior | Signature Beat |
| :--- | :--- | :--- | :--- |
| **`Typical Dive`** | `100–260 m` (`11–27 atm`) | **Antarctic Silverfish** (*Pleuragramma*) & **Antarctic Krill** | Agile under-ice wing corkscrews + `~45 m` Leopard Seal dodge + `+2 m` belly-slide launch |
| **`Deep Record`** | `480–565 m` (`49–57 atm`) | **Glacial Squid** & **Antarctic Lanternfish** | `~15 bpm` bradycardia twilight plunge + air-sac compression + turbo escape launch |
| **`Sleep Dive`** | `0 m` (Snow Shelf) | **4-Second Avian Micro-Naps** | Rhythmic `z z z` microsleeps + eye-blink glances while Leopard Seal patrols under ice & clickable wildlife drifts below |

---

## 4. Landing Page 5-Hero Grid Spec (`4 → 5` Heroes)
- **Tab Badge (`index.html`)**: Update `#tab-heroes .tab-count` from `4` to `5` and add the 5th `.hero-card` (`data-diver="penguin"`) with a sleek swimming/standing Emperor Penguin SVG emblem.
- **6-Track Centered `3 + 2` CSS Grid (`styles.css`)**:
  - Desktop (`> 980 px`): `.card-grid.heroes-grid` uses `grid-template-columns: repeat(6, minmax(0, 1fr))` with each `.hero-card` spanning `grid-column: span 2`—matching Tab 2's exact 3-column card proportions on row 1 (`whale`, `seal`, `weddell`), while positioning cards 4 and 5 cleanly centered on row 2 (`grid-column: 2 / span 2` for `narwhal`, `grid-column: 4 / span 2` for `penguin`) so nothing looks orphaned and future Divers #6 & #7 slot straight in.
  - Tablet (`≤ 980 px`): clean 2-column grid; Mobile (`≤ 640 px`): 1-column stack.

---

## 5. Planned Architecture Hook
- **`ts/types.ts`**: Add `'penguin'` to `DiverSpecies`, extend `DiverSpec.senseLabel.icon` with `'vision'`, add avian narration cue IDs (`launch_penguin`, `adapt_penguin_vision`, `adapt_penguin_airsacs`, `adapt_penguin_hypoxia`, `hunt_penguin_silverfish`, `hunt_penguin_deep`, `sleep_penguin`, `dodge_penguin_leopard`, `return_penguin`), and add penguin spotlight keys (plumage air-coat, micro-bubble boost, avian air sacs, flattened-cornea vision, Leopard Seal dodge).
- **`ts/divers.ts`**: Add `'penguin'` to `DIVER_ORDER` and `DIVER_SPECS` (`maxDepth: 565`, `exhalesBeforeDive: false`, `oxygenStores: { musclePct: 25, bloodPct: 30, lungPct: 45, pillLabel: 'Air Sacs + Lungs' }`, `senseLabel: { icon: 'vision', text: 'Flattened-Cornea Vision' }`, `modeLabels`, `starterChips`, `bioCard`).
- **`ts/simEngine.ts`**:
  - Ice-Shelf Stand → Plunge Arc → Splash takeoff state for `'penguin'`.
  - Stiff-wing underwater flight kinematics + `~45 m` patrolling **Leopard Seal** swoop trigger → `microBubbleBoost` (`2×` burst speed + plumage air depletion) → `+2 m` ballistic parabolic exit arc → snow-shelf belly-toboggan slide → upright stand.
  - `Sleep Dive` shelf micro-nap cycle (`4 s` `z z z` pulses + alert blinks) while Leopard Seal & Antarctic wildlife patrol below.
- **`ts/render/divers.ts` & `ts/renderer.ts`**:
  - Dedicated Emperor Penguin multi-pose renderer (upright standing on shelf, plunge dive arc, sleek stiff-wing swimming silhouette, belly-toboggan slide with snow puffs), twin micro-bubble boundary-layer particle ribbons, and full 4-layer Avian X-Ray (`Plumage Air-Coat`, `Air Sacs + Rigid Lungs`, `Pectoral Flight Keel`, `15 bpm Heart`).
- **`ts/audio.ts` & `ts/narrator.ts` & `ts/content.ts`**:
  - Champagne-fizz micro-bubble burst SFX (`playMicroBubbleBoost`), crisp snow-puff slide cue, and documentary narration scripts for Emperor Penguin beats.
- **`ts/data.ts`, `ts/chatContext.ts`, `ts/ui/controllers.ts`, `ts/app.ts`, `ts/pwa.ts`**:
  - Prey pool calibration (`silverfish`, `krill` for Typical; `squid`, `lanternfish` for Deep Record), Gemini grounding for avian O₂ partitioning / micro-bubbles / Leopard Seal dodge, HUD `'vision'` sense badge, PWA precache bump.
- **`index.html`, `styles.css` & `tests/`**:
  - 5th hero card + 6-track `3 + 2` centered `.heroes-grid`, plus unit/trajectory/chat test coverage in `tests/simulation.test.ts`, `tests/trajectory.test.ts`, and `tests/chat.test.ts`.
