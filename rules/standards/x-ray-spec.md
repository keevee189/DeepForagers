# DeepForagers — Radiographic X-Ray Design Language Specification

> **Status:** Active Standard
> **Scope:** All Hero Divers (`ts/render/divers.ts`) and all Rare Ocean Episodes (`ts/render/episodes.ts`) that feature biological X-Ray (`X`) cutaways.
> **Reference Implementations:** Bull Sperm Whale & Southern Elephant Seal (`ts/render/divers.ts`).

---

## 1. Core Philosophy: Radiographic Glass, Never Opaque FLIR

Every animal in DeepForagers shares one cohesive **"living museum blueprint"** aesthetic when X-Ray (`X`) is enabled:

1. **The body becomes translucent cyan glass** — never an opaque false-color FLIR thermal silhouette.
2. **Every vertebrate shows its structural skeleton** (skull/jaw, articulated spine, ribcage, and fin/limb bones) animating live with the animal's kinematics.
3. **Internal organ systems carry the functional color** (oxygen, heart rate, pressure squeeze, vasoconstriction, thermal heaters, digestion), giving kids immediate high-contrast clarity inside the glass shell.
4. **Thermal storytelling lives *inside* the glass** — for ectotherms (e.g., Marine Iguana) or regional endotherms (e.g., Swordfish), temperature is expressed via a **low-alpha inner thermal wash (`0.18–0.30` α)**, **color-shifting vessels/gills**, and **localized radiant heater halos**, never by painting the entire outer skin opaque red or opaque blue.
5. **Labels follow one museum-diagram grammar** — upright dark-navy pills with organ-matched borders, dotted leader lines, and pinpoint dots directly on each organ.

---

## 2. The 5-Layer Radiographic Stack

```mermaid
flowchart TB
    L1["Layer 1: Translucent Cyan Glass Shell\nExterior skin fades (1 - 0.74·xa) + translucent glass tint (0.18–0.28 α)\n+ bright cyan contour rim rgba(138, 232, 255, 0.78)"]
    L2["Layer 2: Soft Inner Thermal / Core Wash (Optional)\nLow-alpha thermal gradient (≤ 0.28 α) or localized heater radial glow\nbehind skeleton & organs so anatomy stays crisp"]
    L3["Layer 3: Articulated Radiographic Skeleton\nIce-white rgba(226, 244, 255, 0.52–0.65)\nSkull / Jaw / Segmented Spine / Flexing Ribs / Fin or Limb Bones"]
    L4["Layer 4: Functional Organ Systems\nIconic beating heart, lungs or gills, vasoconstricting vessels,\nmyoglobin / red muscle, brain, stomach, and species-unique organs"]
    L5["Layer 5: Upright Museum-Diagram Organ Pills\n12px Nunito desktop (11.5px mobile), dark navy pill, 1px organ border,\ndotted leader (3, 3.5), 2.5px pinpoint organ dot, clamped clear of HUD & widgets"]

    L1 --> L2 --> L3 --> L4 --> L5
```

---

## 3. Exact Design Tokens & Color Semantics

### 3.1 Outer Shell & Rim (Layer 1)
| Token | Value | Usage |
| :--- | :--- | :--- |
| Skin fade factor | `globalAlpha = 1 - xa * 0.74` | Natural skin dims smoothly as `xrayAlpha` (`xa`) goes `0 → 1`; never snaps abruptly. |
| Glass hull fill | `rgba(68–116, 112–152, 160–184, 0.22–0.32)` | Subtle blue-glass interior wash. For thermal episodes, blend with `thermalColor(T, 0.20–0.26)` max. |
| Radiographic contour rim | `rgba(138, 232, 255, 0.78)` | `~1.8–2.0 px` screen width (`2 * px` in normalized body units) around body, head, flukes/tail, and fins/limbs. |
| Appendage glass fill | `rgba(66, 114, 158, 0.35–0.45)` | Translucent flippers, flukes, dorsal/pectoral fins, and legs with matching cyan rim. |

### 3.2 Articulated Skeleton (Layer 3)
| Structure | Color & Stroke | Behavioral Requirement |
| :--- | :--- | :--- |
| Spine / Vertebrae | `rgba(226, 244, 255, 0.55–0.62)` dashed or segmented, `~1.8–2.0 px` | Must follow live body/tail curvature (including undulating tails). |
| Ribcage | `rgba(226, 244, 255, 0.50–0.62)`, `~1.4–1.6 px` | For breath-hold divers, ribs visibly flex inward as lungs compress under Boyle's Law. |
| Skull / Jaw / Bill | `rgba(226, 244, 255, 0.65–0.85)` (or `#fef3c7` accent for hero bones like Blue Whale mandible) | Must articulate with `jawOpen` / `gape` / `bladeYawRad`. |
| Trachea / Air Shunt | Pale cyan segmented rings `rgba(147, 230, 255, 0.65)` | Connects snout/blowhole to lungs in air-breathing vertebrates. |
| Fin Rays / Limb Bones | `rgba(226, 244, 255, 0.48–0.58)` | Subtle phalanges in whale flippers, femur/humerus in reptiles, fin rays in fish. |

### 3.3 Functional Organ Color Grammar (Layer 4)
Use consistent biological color meanings across all species so kids build intuitive literacy:

| Physiological System | Canonical Color(s) | Visual Pattern |
| :--- | :--- | :--- |
| **Heart** | `#ff3b5c` + soft radial glow (`rgba(255, 59, 92, 0.50)`) | Iconic heart silhouette (not a plain oval) pulsing on live `heartPhase` / `heartBeatPhase`. |
| **Lungs** | `#ff9ab6` fill, `rgba(255, 228, 236, 0.90)` stroke, pink glow | Paired/lobed translucent sacs; compress under depth pressure or pulse gently while breathing at surface. |
| **Fish Gills** | Warm coral `#fb7185` (warm water) → icy cyan `#38bdf8` (cold deep water) | 3–4 curved gill arches behind the operculum showing ambient thermal/oxygen exchange. |
| **Core Blood / Aorta** | Vivid crimson `rgba(244, 63, 94, 0.75–0.90)` (or chilled violet-blue in cold-bodied fish) | Continuous dorsal/cranial vessel connecting Heart → Brain & Spine so the heart never floats disconnected. |
| **Peripheral Vasoconstriction** | Warm crimson `#ef4462` (open/warming) ↔ thin icy blue `#4cafff` (constricted/saving heat or O₂) | Matches Southern Elephant Seal's vasoconstriction grammar across all mammals and reptiles. |
| **Brain** | Soft rose-pink `rgba(255, 130, 160, 0.85)` (or `#f472b6` outline + warm glow) | Highlighted inside the cranium to show core-organ protection. |
| **Myoglobin / Red Muscle** | Deep crimson `rgba(159, 18, 57, 0.75)` → plum (as O₂ depletes) | Dorsal/lateral propulsion muscle band. |
| **Stomach / Gut** | Amber/green translucent outline (`#facc15` or `#4ade80`) filling live with prey (krill, algae, squid) | Fill level tracks real foraging progress (`0 → 1`). |
| **Thermal / Specialist Organs** | Warm amber-gold `#ffd166` / `#fde047` (warm/active) ↔ icy cyan `#38e8ff` (cooled/salt-loaded) | E.g., Spermaceti wax, Swordfish eye heater + *rete mirabile*, Iguana nasal salt gland, Weddell spleen. |

---

## 4. Upright Museum-Diagram Organ Callout Pills (Layer 5)

> **Full Messaging & Safe-Zone Standard:** See [canvas-callouts-spec.md](./canvas-callouts-spec.md) for the complete 4-tier on-canvas messaging taxonomy, HUD exclusion margins, typography rules, and anti-overlap contract.

All X-Ray organ labels MUST render upright in viewport space using the shared pill style (`renderLabelPills` in `ts/render/divers.ts`, `drawXrayOrganPills` in `ts/render/episodesShared.ts`, driven by `xrayPillMetrics(viewportWidth)` in `ts/render/hudLayout.ts`):

- **Font:** `700 12px Nunito, sans-serif` on desktop/tablet (`W > 640`), `700 11.5px Nunito, sans-serif` on narrow mobile viewports (`W ≤ 640`) — never ad-hoc `13px system-ui` banners for organ labels.
- **Pill Box:** Desktop (`W > 640`): height `22 px`, horizontal padding `7 px` each side (`bw = textWidth + 14`), corner radius `11 px`. Mobile (`W ≤ 640`): height `20 px`, horizontal padding `6 px` each side (`bw = textWidth + 12`), corner radius `10 px`. Fill `rgba(4, 12, 28, 0.84)`, `1 px` stroke matching the target organ's canonical hex color, text `#f8fbff`.
- **Leader Line:** `1.15 px` width, `${organColor}99`, `setLineDash([3, 3.5])`, drawn from exact screen-projected organ coordinate `(organ.x, organ.y)` to pill center `(lx, ly)`.
- **Pinpoint Dot:** `2.5 px` solid circle in `organColor` right on `(organ.x, organ.y)`.
- **Safe Margins & Collision Avoidance:**
  - Clamp against the **live HUD** per [canvas-callouts-spec.md §2](./canvas-callouts-spec.md#2-viewport-safe-zone--collision-contract): pill box inside `[topInset + 8, viewportHeight − bottomInset − 8]` (Story card height varies per chapter), pushed `≥ 8 px` clear of HUD side cards and Tier 4 card rects (`exclusions`), via the shared `layoutXrayOrganPills()`.
  - Horizontal clamp: `x ∈ [bw/2 + 10, viewportWidth - rightMargin - bw/2]`; Tier 4 widgets reserve their own rect, not a full-height strip.
  - Deterministic vertical relaxation: when two pills overlap horizontally, nudge them apart to at least `26 px` desktop (`W > 640`) / `24 px` mobile (`W ≤ 640`) vertical center-to-center separation so steep dives/lunges never stack pills on top of each other.
- **Sideways phones** (`isLandscapePhone()`): a vital sign that the story's side card shows (heart rate) gets no pill of its own, so fewer than 3 pills are fine there. Its row in the card starts with `♥`; the drawn heart keeps beating. The side card shows only with X-Ray on (`drawSideCard()`).
- **Count, Stability & Brevity:** At most **4 labels** total around the focal anchor (shared across X-Ray pills, spotlight badges, and counted scene labels via `SceneLabelManager` in `ts/render/sceneLabels.ts`), placed in 4 fixed slots (`UL`, `UR`, `LL`, `LR`) that move only with the focal anchor and close when blocked by HUD/panels. Label text stays **fixed** (rare single fixed-text switch per chapter allowed with `≥ 3 s` age floor and `0.5 s` cross-fade); live-updating numbers belong in panels at `≤ 2 Hz` (`panelCadence.ts`). Open-ended labels stay until needed and evict only at `≥ 3 s` (scene labels first, then lowest-ranked X-Ray organ); spotlight badges live their exact `4 s` TTL and wait if all 4 slots hold labels `< 3 s` old. Avoid long prose banners duplicating the story dock.

---

## 5. Crossfade, Scaling & Performance Contract

1. **Smooth Crossfade (`xrayAlpha ∈ [0, 1]`):** Every radiographic layer (glass shell, skeleton, organs, pills) scales cleanly with `xrayAlpha`. When `xrayAlpha <= 0.02`, zero X-Ray geometry is drawn and natural exterior rendering is 100% untouched.
2. **Resolution-Independent Stroke Widths:** When drawing in normalized body-length coordinates (`ctx.scale(L, L)`), always express line widths via `px = 1 / L` (e.g., `2 * px`) so cyan rims, ribs, and spines stay crisp across desktop and mobile viewports.
3. **Biological Completeness:** Never leave >50% of a vertebrate's body blank in X-Ray. Even when an episode's headline organ is localized (e.g., Swordfish eye heater), draw the surrounding spine, ribs, gills/lungs, heart, and dorsal vessel so kids see the *whole* organism working together.
4. **2× X-Ray Inspect Zoom (every hero):** Pausing with X-Ray on and hovering (or opening the fact card of) the hero must ease it to `2×` so kids can look deep inside. Hero Divers scale via `heroInspectZoom`; a Rare Ocean Episode hero registers its own-body feature IDs in `EPISODE_INSPECT_HEROES` (`ts/data.ts`) and draws its body inside `beginHeroInspect()` / `endHeroInspect()` (`ts/render/episodes.ts`), with its organ pills passed `onHero: true` so they follow the zoom while staying upright and clear of the live HUD. Enforced by `tests/hero-inspect-zoom.test.ts`.

---

## 6. Pre-Ship X-Ray Checklist (For `DESIGN.md`, `preview.html` & PRs)

Before marking any new Hero Diver or Rare Ocean Episode ready for review, verify:

- [ ] **Glass shell + cyan rim:** Skin fades (`1 - 0.74 * xa`) into translucent glass with `rgba(138, 232, 255, 0.78)` rim — no opaque FLIR skin.
- [ ] **Articulated skeleton:** Skull/jaw, segmented spine, ribs, and fin/limb bones are present and move with live kinematics.
- [ ] **Connected organs:** Heart uses the iconic `#ff3b5c` silhouette + glow, wired into a vessel/aorta; lungs or gills are present; species-unique organs are clearly highlighted.
- [ ] **Consistent color semantics:** Vasoconstriction/cold shifts crimson → icy blue; thermal washes stay low-alpha (`≤ 0.28`) behind organs.
- [ ] **Museum-diagram organ pills:** Uses `12px` (`11.5px` mobile `W ≤ 640`) `Nunito` dark-navy pills with colored `1px` border, dotted leaders, pinpoint dots, safe HUD margins, and vertical anti-overlap (`≥ 26 px` / `≥ 24 px`).
- [ ] **Natural view unaffected:** Toggling X-Ray OFF restores the exact natural creature with zero visual artifacts.
- [ ] **2× Inspect Zoom:** Paused + X-Ray + hover (or the hero's fact card) eases the hero to `2×` around the inspected point; episode heroes are registered in `EPISODE_INSPECT_HEROES`.
- [ ] **Tests & build green:** `npm run typecheck && npm run build && npm test` pass with zero errors.
