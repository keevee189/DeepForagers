# Design Document — Episode 6: Antarctic Orca Wave-Washing ("The Coordinated Pack-Ice Wave")

> **Idea ID:** `episode-06-orca-wave-wash` · **Code ID:** `orca_wave_wash`  
> **Status:** `Implemented` *(Visual Uplift Shipped)*  
> **Category:** Rare Ocean Episode (Antarctic Polar Aerial Series)  
> **Interactive Visual Storyboard:** [preview.html](./preview.html)  
> **Backlog Index:** [ideas.md](../ideas.md)  
> **Binding Standards:** [x-ray-spec.md](../../../../rules/standards/x-ray-spec.md) · [canvas-callouts-spec.md](../../../../rules/standards/canvas-callouts-spec.md) · [episode-pacing-and-continuity-spec.md](../../../../rules/standards/episode-pacing-and-continuity-spec.md)

---

## 0. Story in One Breath

**Along the sunlit glacial channels of the Antarctic Peninsula's Gerlache Strait, four Type B1 pack-ice killer whales turn basic wave physics into a precision hunting tool.** Resting on a drifting tabular snow floe, a plump Weddell seal seems untouchable—until the matriarch rises vertically beside the ice in a dramatic **spy-hop**, locking eyes on the seal while pulsing family coordination calls beneath the surface. The four whales drop back, align wing-to-wing in lockstep, and charge abreast so their individual **Kelvin bow wakes** merge through **constructive interference** into a single towering turquoise-and-white soliton wave crest. Pass after pass, flexural wave stress cracks chunks clean off the floe—shrinking the seal's raft until the final coordinated surge tilts the slab and washes the Weddell seal into the open lead. In the finale, fluke-slap **bubble bursts** boil around the water as the story branches naturally between two authentic Antarctic outcomes: either the agile Weddell seal weaves through brash ice to haul out safely onto solid coastal fast ice (**Escape**), or the pod closes a tight cooperative pincer to share their catch (**Capture**).

**Why this visual uplift matters:** The original implementation nailed the cooperative physics and two-outcome drama, but visually felt **gloomy, hazy, and distant**—midnight-navy water (`#04172e`), low-contrast dark-blue orcas (`#0c2748`), a blurry radial glow under a flat white floe, and a high drone altitude that made the heroes tiny. This redesign transforms the scene into a **sunlit *Frozen Planet* golden-hour aerial spectacle**—warm low-angle polar light against luminous glacial-teal water, tighter drone framing (`~1.38×` closer), high-contrast diatom-gold Type B1 orcas, sculpted faceted ice shelves, and subtle polar life cues.

---

## 1. Location — Gerlache Strait, Western Antarctic Peninsula

| Field | Value |
| :--- | :--- |
| **Pin** | `65.1°S, 64.0°W` — Gerlache Strait, Western Antarctic Peninsula |
| **Region** | Antarctica / Southern Ocean |
| **Season** | Austral summer (December–March, low-angle golden polar sun & breakup pack-ice leads) |
| **Depth & Water** | `0–40 m` aerial surface view (`~75°` oblique drone perspective), `-1.8°C` luminous glacial sea |
| **Why here** | Sheltered, steep-walled glacial channels along the Western Antarctic Peninsula trap flat, tabular pack-ice floes right next to deep open leads—the exact hunting grounds where Pitman & Durban (2012) documented **Type B1 (Pack-Ice) killer whales** executing coordinated wave-washing. |

---

## 2. Scientific & First-Principles Audit

- **Antarctic Type B1 ("Pack-Ice") Killer Whales** (Pitman & Durban, 2012, *Marine Mammal Science*):
  - Specialized mammal-eating ecotype (`~7–8.5 m`, `~4–6 tonnes`) targeting Weddell seals (*Leptonychotes weddellii*) resting on drifting floes.
  - **Distinctive coloration:** Unlike stark black-and-white offshore orcas, Type B1 orcas carry a **large slanted white eye patch**, a distinct **two-tone dorsal cape**, and a **warm golden-ochre / yellowish diatom film** (*Cocconeis* algae) tinting their light patches—an authentic biological signature that also adds natural warm color against cold glacial water.
- **Spy-Hopping & Acoustic Coordination:**
  - Pods routinely **spy-hop** vertically beside a floe to confirm species (they strongly prefer Weddell seals over crabeater or leopard seals), while broadcasting pulsed family calls to synchronize pod spacing before the charge.
- **Constructive Wave Interference & Flexural Ice Fracture:**
  - Four whales charging abreast (`~1 body-width` apart) at `~7–9 m/s` merge their individual **Kelvin V-shaped bow wakes** into a single amplified soliton crest (`+1.2–1.9 m` wave lift).
  - Just before reaching the floe edge, the whales **dive steeply underneath the ice** (`z: -1 m → -6.5 m`) while their momentum drives the wave crest straight onto and over the slab.
  - When a floe is too large to wash in one pass, the pod intentionally **fractures** it first—wave-induced bending stress snaps slabs off the perimeter until the shrunken floe tilts (`16–24°`) and flushes the seal into the lead.
- **Fluke-Slap Bubble Bursts & Dual Outcomes:**
  - Once the seal is in the water, Type B1 orcas blow bubble clouds and slap their flukes to create disorienting underwater turbulence, keeping the seal away from nearby floes. Real hunts do not always end the same way—roughly half the time an agile Weddell seal reaches thick fast ice or dense brash ice; otherwise the pod completes a cooperative harvest.

### Numbers Audit
| Claim | Value used | Confidence |
| :--- | :--- | :--- |
| Type B1 adult length | `~7.5–8.5 m` (pod of 4 abreast) | High (Pitman & Durban 2012) |
| Antarctic surface water temp | `-1.8°C` (saline freezing point) | High |
| Constructive wave crest height | `+1.2–1.9 m` above mean lead | High |
| Multi-pass fracture & tilt | `2–3` passes; floe shrinks `100% → 44%`, tilts up to `24°` | High |
| Episode pacing & story clock | `115 s` real (`[0, 19, 51, 91, 115]`) → `112 s` story (`[0, 16, 48, 88, 112]`) | High |

---

## 3. Visual Uplift & Cinematography System ("Frozen Planet Golden-Hour Pass")

Designed strictly to comply with [x-ray-spec.md](../../../../rules/standards/x-ray-spec.md) and [canvas-callouts-spec.md](../../../../rules/standards/canvas-callouts-spec.md) while directly solving all visual issues identified in video review:

| Problem Identified | Upgraded Visual Solution | Exact Palette & Technique |
| :--- | :--- | :--- |
| **1. Gloomy midnight-navy ocean** | **Luminous sunlit glacial teal-indigo sea** with low-angle polar golden sun glints & directional swell shimmer | `#11628b → #093e62 → #05223b` ocean gradient; NW warm polar sun wash (`rgba(255, 240, 204, 0.14)`); directional glacial swell ridges (`rgba(138, 232, 255, 0.10)`); warm champagne-gold sun sparkles (`rgba(255, 244, 214, 0.55)`) |
| **2. Tiny, low-contrast blue-on-blue orcas** | **Closer drone altitude (`~1.38×` zoom)** + **flipped underwater contrast** + **authentic diatom-gold Type B1 markings** | Submerged orcas read as crisp deep charcoal-ink silhouettes (`#04101d`) with **turquoise caustic ripples** dancing over their backs & glowing diatom-gold (`#f6e5b3`) eye patches/capes; surfacing whales show glistening wet dorsal specular rims & glassy **fluke-print rings** |
| **3. Hazy, flat white ice floe & gray brash dots** | **Crisp sculpted glacial ice** with stepped underwater turquoise ledges & warm-vs-cool polar lighting | Replace blurry radial glow with **2-tier faceted underwater turquoise ice shelves** (`rgba(34, 211, 238, 0.36)` + `rgba(14, 165, 233, 0.22)`); NW sunlit warm cream rim (`#fffaf0`) + SE cool sapphire-periwinkle snow shadows (`#b7d4ee`); wind-carved sastrugi ridges; faceted mini brash-ice cubes |
| **4. Monotone blue/white mood & sterile coast** | **Golden-hour coastal peaks + subtle living polar cues** | Coastal glacial ridges catch warm rose-gold polar light (`#fce5cf`) on NW facets & cool slate-blue shadows (`#5a7ea6`) on SE faces; a lone **Antarctic petrel** glides high across the frame with a soft shadow; tiny **Adélie penguins** watch safely from the far coastal shelf; the Weddell seal exhales soft frosty breath mist |
| **5. Flat top-down spy-hop icon** | **Dramatic 3/4-tilted spy-hop** | Angled vertical rostrum rising through a foaming white water collar, cascading water droplets, glistening wet black skin, warm diatom-cream throat/eye patches, and subtle cast shadow toward the ice |
| **6. Spotlight / HUD clutter** | **Clean 4-tier messaging (`canvas-callouts-spec.md`)** | Dedicated right-edge **Tier 4 Pod & Wave Telemetry Card** (`156 px` wide, `rightMargin = 182 px`), concise Tier 3 beat badges, and Radiographic X-Ray (`X`) with upright `10.5px` museum pills + live left-docked Side-Profile Wave-Lift diagram |

---

## 4. 4-Chapter Story Arc & State Flow (`112 s` Story / `115 s` Real)

```mermaid
flowchart LR
    CH1["Ch 1: Pack-Ice Scout\n0–16 s story (0–19 s real)\n3/4 Spy-Hop + Pulsed Calls"]
    CH2["Ch 2: Formation Surge\n16–48 s story (19–51 s real)\n4-Abreast Soliton + 1st Calving"]
    CH3["Ch 3: Wash & Fracture\n48–88 s story (51–91 s real)\nMulti-Pass Shrink -> 24° Overwash Flush"]
    CH4E["Ch 4a: Bubble Escape\n88–112 s story (91–115 s real)\nS-Turns -> Solid Coastal Fast Ice"]
    CH4C["Ch 4b: Cooperative Pincer\n88–112 s story (91–115 s real)\nTight Pod Ring -> Shared Harvest"]

    CH1 --> CH2 --> CH3
    CH3 -->|Escape outcome| CH4E
    CH3 -->|Capture outcome| CH4C
```

| Chapter | Story Window | Real Window | Title | Visual & Behavioral Beats |
| :--- | :--- | :--- | :--- | :--- |
| **Ch 1** | `0–16 s` | `0–19 s` | **Pack-Ice Scout** | Sunlit Gerlache Strait lead (`-1.8°C`). The Weddell seal rests in a snow hollow on a sculpted tabular floe, exhaling tiny frost puffs. The Type B1 matriarch rises in a glistening 3/4 **spy-hop** beside the west edge while pulsing cyan-gold acoustic rings to her 3 waiting pod-mates. |
| **Ch 2** | `16–48 s` | `19–51 s` | **Formation Surge** | The 4 orcas drop back, align abreast wing-to-wing (`100% Sync`), and accelerate together. Individual V-shaped **Kelvin bow wakes** + glassy fluke prints merge into a glowing turquoise-and-white **constructive soliton crest** (`+1.6 m`). The whales dive smoothly under the floe as the wave slams the ice, spiderwebbing bright turquoise fracture cracks and calving a large drifting shard off the perimeter! |
| **Ch 3** | `48–88 s` | `51–91 s` | **Wash & Fracture** | The pod loops around for Pass 2 (and Pass 3 on 3-pass runs), cracking the floe down to `~44%` original area. On the final synchronized surge (`+1.9 m` crest), foaming emerald-white overwash floods across the tilting slab (`24°`), flushing the Weddell seal cleanly off the east edge into the open lead. |
| **Ch 4** | `88–112 s` | `91–115 s` | **Bubble Escape / Cooperative Pincer** | Expanding **fluke-slap bubble-burst rings** boil across the channel. In **Escape** mode, the Weddell seal weaves agile S-turns through bobbing brash-ice cubes to haul out safely on the sunlit Antarctic coastal fast ice. In **Capture** mode (toggleable in preview!), the pod closes a tight cooperative pincer and circles together in crimson surface churn. |

---

## 5. Radiographic X-Ray (`X`) & Telemetry Design

- **Sub-Ice Radiographic Reveal (`X`):** When the 4 orcas dive underneath the opaque white snow floe (`underIce = true`), X-Ray renders them in canonical **Radiographic Glass** (`rgba(34, 211, 238, 0.22)` hull, `rgba(138, 232, 255, 0.84)` rim, articulated dashed vertebral spine, ribcage, beating `#ff3b5c` heart + dorsal aorta, and forward hydrodynamic thrust vectors) visible right through the ice cap.
- **Phase-Alignment & Wave-Energy Overlay:** Dashed cyan lockstep line linking all 4 abreast orcas during the charge + wave-energy arrows showing constructive superposition (`4× wake → 1 soliton crest`).
- **Side-Profile Wave-Lift Inset (Left-Docked):** Live cross-section showing the soliton crest height (`+m`), floe tilt angle (`°`), remaining floe area (`%`), and the orcas diving cleanly beneath the ice slab.
- **Layer 5 Upright Museum-Diagram Pills (`canvas-callouts-spec.md`):** Concise `10.5px` dark-navy pills with colored borders and dotted leaders (`Type B1 Pod • 100% Sync`, `Soliton Crest • +1.8 m`, `Ice Floe • 44% Area`, `Weddell Seal • ♥ 38 bpm`), clamped inside `y ∈ [92, h - 134]` and clear of the right-edge Tier 4 Telemetry Card (`rightMargin = 182 px`) with deterministic `≥ 22 px` vertical anti-overlap.

---

## 6. Planned Production File Mapping (After Visual Go/No-Go Approval)

| File | Planned Changes |
| :--- | :--- |
| `ts/render/episodes.ts` | Upgrade `drawOrcaWaveWashEpisode()` with Golden-Hour glacial ocean, NW sun wash & twinkling glints, `~1.38×` closer aerial framing, 2-tier faceted underwater ice shelves, sculpted sastrugi snow & cracks, faceted brash-ice cubes, high-contrast diatom-gold Type B1 orcas with submerged caustic ripples & fluke prints, 3/4-tilted spy-hop, rose-gold coastal peaks + Adélie penguins + gliding petrel, and compliant Radiographic X-Ray + Tier 4 Pod & Wave Telemetry card. |
| `ts/episodes.ts` | Verify `projectAerialToScreen()` / hit-target screen coordinates stay aligned with the closer framing and that all `C^0` chapter-boundary invariants remain intact. |
| `tests/simulation.test.ts` & `tests/narration.test.ts` | Verify all continuity, hit-testing, pill-layout, and narration headroom tests stay green via `npm run typecheck && npm run build && npm test`. |

---

## 7. Interactive Preview Controls ([preview.html](./preview.html))

Open [preview.html](./preview.html) directly in any browser to evaluate the full visual uplift:
- **Chapter Jumpers (`1–4`):** `1 Scout`, `2 Surge`, `3 Wash`, `4 Finale`
- **Before / After Look Toggle (`L`):** Toggle between **☀ Golden-Hour Uplift** (new) and **🌑 Legacy Midnight** (original `#04172e` palette & `1.0×` distant zoom) right on the live canvas for instant side-by-side comparison!
- **Outcome Toggle (`O`):** Switch live between **Escape** and **Capture** endings
- **X-Ray Toggle (`X`):** Inspect sub-ice radiographic orcas, phase-alignment vectors, upright organ/physics pills, and the live Side-Profile Wave-Lift inset
- **Playback (`Space`, `S`, clickable timeline scrubber):** Pause/Play, `1× / 2×` speed, and instant scrubbing across `0–112 s`.
