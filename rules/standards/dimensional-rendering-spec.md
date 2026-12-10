# DeepForagers — Dimensional Rendering Spec ("Depth & Form")

> **Status:** Active Project Standard
> **Scope:** The natural (non-X-Ray) rendering of every creature and scene in Rare Ocean Episodes (`ts/render/episodes.ts`) and Hero Divers (`ts/render/divers.ts`, `ts/renderer.ts`), plus every Stage 1 storyboard thumbnail and `preview.html`.
> **Applies to:** All **new** episodes/divers, and any **existing** episode/diver whose renderer is modified. Shipped episodes that predate this standard are brought into line through a separate retrofit fix (`plans/fixes/`), not silently.
> **Companion Specs:** [x-ray-spec.md](./x-ray-spec.md) · [canvas-callouts-spec.md](./canvas-callouts-spec.md) · [episode-pacing-and-continuity-spec.md](./episode-pacing-and-continuity-spec.md)

---

## 1. Core Principle: Give the Eye Light and Depth

A canvas is flat, but the ocean is not. Flat single-color silhouettes on flat water read as "plain 2D" and make the story feel like clip art. DeepForagers draws **form** (shading that shows a body is round), **light** (one consistent light source), and **depth** (near things crisp, far things fading into the water), so kids feel they are looking *into* the ocean.

Stylized, not photoreal: every cue below must stay simple, readable, and kid-friendly.

---

## 2. Three Treatment Tiers (by importance and distance from the action)

| Tier | Who | Required depth cues |
| :--- | :--- | :--- |
| **A — Hero** | The featured animal(s) of the episode or dive | (1) **Form shading** across the body (use the animal's real countershading where it has one: dark back → light belly, with a shadowed underside edge). (2) **Highlight + rim light** from the scene's light source. (3) **Markings that follow the body's curve** (bars, stripes, spots wrap around the body instead of lying flat). (4) **Near/far appendages**: the far fin/flipper/limb sits behind the body and darker; the near one overlaps the body and is lighter. (5) **Eye specular** dot. (6) Translucent structures (fins, sails, membranes, jelly bells) show **transmitted light** where the light source is behind them. |
| **B — Supporting actor** | Prey, partners, rivals, and groups near the action (bait balls, packs, schools being hunted) | Form shading (at least a two-tone body gradient or a dark back edge) **and** front/back layering: groups have a dimmer, smaller **back layer** and a crisp **front layer**, so the group reads as a volume, not a flat patch. Individuals must stay visible against the water (e.g., silver fish get a thin dark back). |
| **C — Background** | Objects that are far from the action or unimportant (distant fish, seabirds, far kelp, debris) | Flat 2D is allowed, but **depth haze is mandatory**: smaller scale, lower contrast, and color/opacity fading toward the water color with distance (typical opacity `0.35–0.7`). |

An actor's tier can change over time: a background fish that swims into the action is promoted to Tier B for that stretch.

## 3. The Scene Has Depth Too

- **Water column:** a vertical gradient that darkens with depth (never a single flat fill), plus **light shafts** in sunlit scenes and continuous ambient motion (`episode-pacing-and-continuity-spec.md`).
- **Air–water boundary (when visible):** sky brightening toward the horizon, a white surface line, and the **waterline light-reflection band** (muted back-wave band, bright highlight, then the water stepping down in tone).
- **Dark scenes** (twilight/midnight zone, brine pools, night): no fake sunlight. Form comes from soft ambient light, bioluminescence, or the episode's own light sources, still with depth haze.

---

## 3.5 2.5D World Depth & Ecosystem Parity (`ts/render/depth25d.ts`)

Every experience in DeepForagers is 2.5D — upgrade the **whole visible world**, never just the hero:

1. **Shared 2.5D Primitives:** Reuse `ts/render/depth25d.ts` (`projectZ`, `depthHazeAlpha`, `drawDepthSnowPass`, `drawEpisodeWaterColumn25d`, `drawDorsalCaustics`, `drawVolumetricSonarCone`, `drawBioBloomLayer`, `computeCreatureDepth`, `computeEpisodeActorDepth`, `projectCreatureScreenX`, `computeRollForeshortening`) rather than duplicating ad-hoc parallax or blur code.
2. **Ecosystem Parity & All-Mode Coverage:** Audit **every** spawning wildlife species, prey, companion pod, cameo actor, and background prop across **all modes/chapters** (Normal, Deep, Sleep, or Ch 1–4 + Replay) so zero flat 2D cutouts sit beside a 2.5D hero. Never leave placeholder geometric silhouettes (chopped rectangles, plain ovals, or flat pixel squares) for cameo or supporting actors beside a 2.5D hero — upgrade them to real 2.5D biological anatomy.
3. **Foreground "Through-the-Lens" Safety:** Soft foreground bokeh and small foreground creatures (`z < 0`) must use **once-cached offscreen sprites** (never per-frame `ctx.filter = 'blur(...)'`), throttle ~35% on mobile (`W ≤ 640`), keep large predators behind the hero, and fade cleanly in X-Ray (`1 - 0.85 * xa` for bokeh; `1 - 0.45 * xa` for foreground critters).
4. **Synced Hit-Testing:** Any horizontal/scale 2.5D parallax applied to clickable creatures or features must call the **exact same pure projection helper** in both the renderer and `hitTestScene`.

---

## 4. Guardrails

1. **Readability first:** a depth cue must never reduce the silhouette contrast between an actor and the water. If shading makes a hero blend into the background, separate by **brightness** (light water vs. dark animal or the reverse), not by adding more hue.
2. **One consistent light source per scene:** highlights, rim light, transmitted light, and light shafts all agree on where the light comes from.
3. **X-Ray compatibility:** all natural-view shading, highlights, and markings fade with the skin (`globalAlpha = 1 - 0.74 * xa`, [x-ray-spec.md](./x-ray-spec.md)) and never compete with the radiographic glass shell. With X-Ray off, the natural view is restored exactly.
4. **Performance:** creatures that appear in large numbers (`> ~20`, e.g., bait balls, krill swarms) use **cached, pre-rendered sprites or shared gradients**, never a new gradient per individual per frame.
5. **Motion-driven light:** where the hero turns, rolls, or flexes, its highlight and shading follow the body's orientation, driven by `state.time` / kinematics so nothing freezes on boundary holds.
6. **Hero framing & viewport-aware zoom:** size and frame the hero subject as the unmistakable centerpiece around which the story unfolds — zooming in closer on the ocean if needed, without distorting biological proportions relative to nearby prey or props. If a desktop centerpiece zoom would crowd or clip a narrow mobile viewport (`width < 640 px`) — including under `2×` X-Ray inspect zoom — define two distinct zoom values based on viewport width (`baseScale` for desktop/tablet, `mobileScale` for narrow viewports).
7. **Vivid & accurate feeding / signature-action animation:** the moment an animal captures, manipulates, or consumes its prey (or performs its signature foraging act) is a centerpiece of the story and must be animated vividly and true to the species' real biomechanics — never reduced to a generic lunge or instant prey vanish. Show the articulated anatomical sequence (e.g., jaw kinematics, throat/pouch expansion, suction streamlines, appendage grip, or engulfment) clearly in both natural view and X-Ray (`X`), scaled so the action reads unmistakably at `1280×800` and `390×844`.

---

## 5. Pre-Ship Dimensional Rendering Checklist

- [ ] **Tier map:** `DESIGN.md` lists each actor and its tier (A / B / C).
- [ ] **Hero (Tier A):** form shading, highlight/rim light, body-wrapping markings, near/far appendages, eye specular, and transmitted light on translucent parts.
- [ ] **Supporting actors (Tier B):** body shading plus back/front layering for groups; individuals remain visible against the water.
- [ ] **Background (Tier C):** depth haze applied (smaller, lower contrast, fading toward the water color).
- [ ] **Scene depth:** depth gradient in the water, light shafts in sunlit scenes, waterline reflection band where the surface is visible; dark scenes use ambient or bioluminescent light instead of fake sun.
- [ ] **Readability:** each actor's silhouette is clear against the water at `1280×800` and `390×844`.
- [ ] **One light source:** all highlights and shafts agree.
- [ ] **X-Ray compatible:** shading fades with the skin; X-Ray off restores the exact natural view.
- [ ] **Performance:** many-individual actors use cached sprites or shared gradients.
- [ ] **Hero framing & viewport-aware zoom:** hero is framed as the unmistakable centerpiece without breaking relative prey proportions, using two viewport-width zoom values (`desktop` vs. `mobile < 640 px`) if desktop zoom is too large for mobile.
- [ ] **Vivid & accurate feeding / signature-action animation:** prey capture and consumption (or signature foraging act) is animated with clear, biomechanically accurate articulation (no generic lunge or instant vanish) in both natural view and X-Ray.
- [ ] **2.5D ecosystem parity:** Every spawning wildlife species, prey, and secondary-mode companion (e.g., Sleep Mode pod) in the experience's region/chapters is audited and shaded—zero flat cutouts left beside a 2.5D hero.
- [ ] **Zero live blur filters:** All foreground bokeh and bioluminescent bloom use once-cached offscreen sprites (`ts/render/depth25d.ts`), throttled on mobile (`W ≤ 640`), and fade cleanly in X-Ray.
- [ ] **Synced 2.5D hit-testing:** Click/hover hit-testing uses the same `projectCreatureScreenX` / `computeCreatureDepth` math as the renderer.
