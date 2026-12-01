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
| **1. Organ / X-Ray Pills** | Live anatomical & physiological readouts (`♥ 32 bpm`, `Lungs 24%`, `Eye Heater • 22°C`) | `renderLabelPills()` (`divers.ts`) / `drawXrayOrganPills()` (`episodes.ts`) | `700 10.5px Nunito, sans-serif`, `18 px` dark-navy pill (`rgba(4, 12, 28, 0.84)`), `9 px` radius, `1 px` organ-color border, `#f8fbff` text | Required: `1.15 px` `[3, 3.5]` dashed leader (`${color}99`) + `2.5 px` pinpoint dot directly on the organ |
| **2. Environmental / Physics Callouts** | Labeling non-organ scene features (halocline, brine rim, bow wave, krill swarm) | `drawDottedCalloutLeader()` (`episodes.ts`) | Same dark-navy pill / `Nunito` typography anchored in quiet water margins | Required: dotted leader (`[3, 4]`) + `3.2 px` anchor dot so text never covers live actors |
| **3. Kinetic Story-Beat Badges** | Brief dramatic visual cues (`LOCKED`, `ACHOO!`, `WARM EYE: 10× FASTER`) | Dedicated badge / pop renderer | `800 11–13px Nunito / Outfit`, high-contrast pill or comic stroke, `≤ 4–5 words`, transient (`< 4 s`) | Anchored near action or upper safe zone; never overlaps Tier 1 organ pills |
| **4. Persistent Telemetry Cards** | Episode-specific live story clocks (Body Heat Thermometer, Eye vs. Water Temperature) | Dedicated side-card renderer | Rounded glass card (`14 px` radius, `rgba(4, 12, 28, 0.78)`), `Outfit` / `Nunito` labels | Docked cleanly on the right edge (`rightMargin` reserved); never floats over the hero |

---

## 2. Viewport Safe-Zone & Collision Contract

```mermaid
flowchart TB
    TOP["Top Nav Bar Exclusion Zone\ny < 92 px — NEVER place pills here"]
    STAGE["Active Canvas Safe Zone\ny ∈ [92, height - 134]\nx ∈ [10 + bw/2, width - rightMargin - bw/2]"]
    RIGHT["Right-Edge Telemetry Zone (Optional)\nwidth - rightMargin .. width\n(e.g., 124 px Iguana Thermometer, 156 px Swordfish Panel)"]
    BOT["Bottom Story Dock Exclusion Zone\ny > height - 134 px — NEVER place pills here"]

    TOP --- STAGE
    STAGE --- RIGHT
    STAGE --- BOT
```

### Mandatory Layout Rules
1. **HUD Exclusion Clamping:** Every Tier 1–3 pill MUST be clamped to `y ∈ [92, viewportHeight - 134]` and `x ∈ [10 + bw / 2, viewportWidth - rightMargin - bw / 2]`.
2. **Right-Edge Telemetry Clearance:** Whenever an episode draws a Tier 4 side card (e.g., Iguana's `96 px` Body Heat thermometer or Swordfish's `128 px` Temperature panel), pass `rightMargin = cardWidth + 24..28 px` into `drawXrayOrganPills()` so no pill or leader ever touches the card.
3. **Deterministic Vertical Anti-Overlap:** Use `layoutXrayOrganPills()` (pairwise vertical relaxation enforcing `≥ 22 px` center-to-center spacing whenever horizontal pill spans overlap) so steep dives, vertical lunges, or narrow mobile viewports never stack two pills on top of each other.
4. **Always Upright:** Organ pills MUST remain horizontal (`0°` rotation) in viewport space even when the animal pitches vertically or flips direction (`facing < 0` / `dirScale < 0`).

---

## 3. Copy & Typography Rules

1. **Bundled Fonts Only:** Always use **`Nunito`** (pills, readouts, body labels) or **`Outfit`** (headers, telemetry titles, map labels) — never raw `system-ui` or generic sans-serif stacks for canvas pills.
2. **Brevity (`≤ 32` characters per pill):**
   - ✅ Good: `♥ 32 bpm`, `Vessels: Constricted • Saving Heat`, `Eye Heater • 22°C (+15°C)`
   - ❌ Avoid: `"Diving into colder water • eye heater switching on"` (belongs in the Story Dock narration, not floating on the canvas!).
3. **No Duplicate X-Ray Explainer Banners:** When X-Ray (`X`) is enabled, Tier 1 dotted organ pills are the **sole** anatomical explanation around the creature. Do not add a second floating yellow/amber prose banner summarizing the same physiology.
4. **Live Telemetry Formatting:** Use compact symbols (`♥`, `°C`, `%`, `atm`, `m/s`, `•`) and update numbers smoothly from simulation state rather than hardcoding static text.
5. **Color-Coded Meaning:** A pill's `1 px` border, dashed leader, and pinpoint dot MUST match the exact canonical organ color defined in [x-ray-spec.md](./x-ray-spec.md#33-functional-organ-color-grammar-layer-4) (e.g., `#ff5c7c` heart, `#ff9ab6` lungs, `#5ce1ff` / `#fb7185` vasoconstriction, `#fde047` thermal heater, `#38bdf8` cold gills, `#e2f4ff` bone).

---

## 4. Pre-Ship Canvas Messaging Checklist

Before shipping any new Hero Diver or Rare Ocean Episode, verify:

- [ ] **Shared helper used:** All X-Ray organ labels render through `renderLabelPills()` (`divers.ts`) or `drawXrayOrganPills()` (`episodes.ts`).
- [ ] **Zero ad-hoc X-Ray banners:** No unbordered `system-ui` floating boxes or unboxed floating vitals (`♥ bpm`) next to the creature.
- [ ] **Zero Story Dock duplication:** On-canvas pills stay concise (`≤ 32` chars) and complement rather than repeat the bottom caption.
- [ ] **Safe margins verified:** Tested at both desktop (`1280×800`) and narrow/mobile (`390×844`) widths — pills clear the top bar, bottom dock, and any right-edge telemetry card with zero vertical overlap.
- [ ] **Unit-tested layout invariants:** Pure pill-layout invariants remain green in `tests/simulation.test.ts`.
