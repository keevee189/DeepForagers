# DeepForagers: adversarial review of the Dec 5–6 work

Reviewed on 2026-12-06 on branch `episode-bottle-nose-dolphin` at `bf8723b` (`main` is at `d9c8cf7`). I changed no code.

## Summary

- **The baseline passes.** Typecheck, build and all 357 tests pass. I ran 12 browser walks (6 features, each at 1280×800 and 390×844): zero console errors and zero failed requests. Deep links, Esc, Back, bad URL params and rapid chapter-key mashing all behaved.
- **What the existing review gates missed:** text from shared code leaking into the new features with the wrong species or the wrong place. One of these is a claim the design itself marked Refuted ("No Bends"). Another is sperm-whale sonar numbers on the beaked whale. The dolphin episode also has visual physics problems: a dolphin hovers in mid-air, and the "knee-deep" water is drawn about 8 m deep.
- **Fix the dolphin Must-Fix items before merging its branch.** Then fix the science leaks in Diver C and Diver D, which are already on `main`.

**Severity tiers:**

- **Must-Fix:** wrong on screen, a broken spec, or a wrong claim.
- **Should-Fix:** a real problem that doesn't block.
- **Pre-existing:** older code that a new feature now makes visible.

**How frame rates were measured:** in headless Chrome. The control run (Sailfish) scored 99–100 % on the same setup. Treat the numbers as relative, and re-measure on a real GPU.

## Episode 24, Bottlenose Dolphin (not merged)

### Must-Fix

1. **The whole episode is labelled as Antarctica and as a sperm whale.**
   - The zone pill says `Polar Surface · 0 m · Polar Sunlight`.
   - The brand line says `Bull Sperm Whale • Southern Ocean`.
   - The Gemini intro says "at 1 m in the Antarctic Surface with our Bull Sperm Whale (Physeter macrocephalus)".
   - The Gemini prompt sends `Active Diver: sperm whale`. With X-Ray on (the default), it also sends the sperm whale's oxygen stores.

   **Cause:** the episode sets `recommendedDiver: 'whale'`, and any depth under 5 m maps to the `surface` zone (`ts/ui/controllers.ts:712`, `ts/app.ts:3209`, `ts/chatContext.ts:175`). Sailfish uses the same code. The dolphin is the first episode that stays under 5 m the whole time, so it is wrong throughout. A test in `tests/simulation.test.ts` asserts `recommendedDiver === 'whale'`, so the test locks the bug in.
2. **"Knee-deep" water is drawn about 7–8 m deep.** A 2.5 m dolphin is about 110 px long, and the water is about 340 px deep. Three different depths show at the same time:
   - the HUD says `1 m`;
   - the card says `Bank Depth 0.5–0.7 m`;
   - the label says `0.6 M` (`< 1 m` on mobile).

   The episode's core hook looks false on screen.
3. **The catcher dolphin hovers in mid-air.** At u = 1, `evaluateDolphinSnap` leaves `catcherSurge` at 0.65. So through the 4.15 s aftermath hold and the rewind, the catcher hangs 34–52 px above the waterline. It is also already in the air before Beat A starts.
4. **The shipped wording drifts from the approved hedges (claims C4 and C5).**
   - "Mullet refuse to swim…" was cut by the adversarial check as anthropomorphic. It still appears in the Ch3 story card (`ts/app.ts:2733`), the mullet fact card (`ts/episodes.ts:908`) and the Ch3 narration (`ts/content.ts:2023`). The narration WAV contains it too, so the clip must be regenerated.
   - The story card and the catcher fact card say "catchers intercept them in mid-air". The approved wording is "some land right in reach".
5. **An on-screen number has no source.** The mullet fact card says "< 0.4 s airborne arc", and no claims row covers it. Physics check: to clear the wall to dolphin-head height (0.3 m or more), the fish needs at least t = 2√(2h/g) ≈ 0.5 s in the air.

### Should-Fix

6. **Badges cover the replay header.** At 1280×800 the spotlight badges `Airborne Mullet Leap` and `Mid-Air Catch · Press X` overlap the `↺ SLOW-MO REPLAY` header, about 14 s and 26 s into Ch3.
7. **Overlaps at 390×844.**
   - In Ch1, the Tier 2 label `Carbonate Mud Bank (<1 m)` hides the `Lungs • rapid breath` pill.
   - In Ch2, `Pan Bone + Jaw Fats` collides with `Ring-Maker Tight Circle`.
   - The card cuts off `1 Ring-Maker + 3 Catche…` and shows `Ring Size: Whipped (~0.0 m)`.

   The pill test copies the organ coordinates by hand and checks only the card's rectangle, so it cannot catch any of these.
8. **The silt ring never visibly settles.** About 25 s into Ch4 it is still full height and opaque, although the card says "Fading" and the narration says it settles.
9. **The X-Ray hearts are too big.** On all four dolphins they are oversized pink blobs that spill outside the body outline.
10. **The ring-size source looks misattributed.** `DESIGN.md` credits "3.4–14.1 m (mean ~8.0 m in Florida Bay)" to Ramos et al. 2022. That study took place in Chetumal–Corozal Bay (Belize/Mexico), not Florida Bay ([Ramos et al. 2022](https://lumcon.edu/publication/lords-of-the-rings-mud-ring-feeding-by-bottlenose-dolphins-in-a-caribbean-estuary-revealed-from-sea-air-and-space/)). Check which paper the numbers come from before `~8 M SILT RING` stays labelled as a Florida Bay figure.
11. **Gemini has no guide notes for this episode.** The Larvacean and Octopus episodes have them. Without them, nothing stops Gemini from repeating the "fish leap straight into the dolphins' mouths" myth as fact.

## Hero Diver D, Pacific Bluefin Tuna (on main)

### Must-Fix

1. **An Antarctic label appears in the Kuroshio scene.** `Thermocline / Halocline • -1.3°C → +0.7°C` is drawn at the bottom right, beside the correct `200 m — Kuroshio Thermocline` line.
2. **The cavitation limit is applied at depth.** The hunt banner (`ts/divers.ts:2205`) and the bio card say "sharp turn at {targetDepth} m, bursting within the ~36–54 km/h cavitation limit". Claim C6 limits this to the surface. At 300–550 m the pressure is 30–55 atm, so cavitation is not the limit there.
3. **The Oxygen bar drains like a breath-hold.** It falls from 100 % toward a 20 % floor (`ts/simEngine.ts:4511`). Bluefin are obligate ram ventilators: they breathe all the time while swimming, so there is no breath to hold.

### Should-Fix

4. **Three different heart states show at once.** The X-Ray pill says `Heart (rewarming)` while the fish is descending at 40 m, the THERMAL ENGINE card says `Heart: steady`, and the HUD says `Heart Rate slowing`.
5. **The `SHARP VISION` tile shows the wrong value:** `24/7 Ram Flow`.
6. **The Gemini prompt treats the tuna like a mammal.** It adds "Oxygen Store Partitioning … 0% Lungs" (`ts/chatContext.ts:280`).
7. **The gauges are off.** The depth gauge runs 0–2,400 m for a fish that stops around 800 m. Pressure rounds high: at 165 m it shows 18 atm, where the physics gives 17.4 atm.
8. **This diver has the worst frame rate in the set.** 84.6 % smooth in Ch1 and 88 % in Ch4, with 50 ms frames, against 99–100 % for the control.

## Hero Diver C, Cuvier's Beaked Whale (on main, not yet archived)

### Must-Fix

1. **A claim the design marked Refuted is on screen and in the Gemini prompt.** C8 in `DESIGN.md` is marked **Refuted → Hedge**, yet it ships in three places:
   - the HUD shows `Lung Volume 6% • No Bends` (`ts/ui/controllers.ts:771`);
   - a spotlight shows `Alveoli Sealed • No Bends` (`ts/simEngine.ts:3590`);
   - the Gemini prompt says "N₂ cannot enter blood (No Bends)" (`ts/chatContext.ts:294`).
2. **The beaked whale uses sperm-whale sonar.** While repositioning, it falls into the sperm-whale `else` branch (`ts/simEngine.ts:4292`). The HUD then shows `1.7/s • 10 kHz`, and the code cools a spermaceti organ. Real Cuvier's clicks are frequency sweeps centred near 42 kHz, about 0.38 s apart, up to about 214 dB ([Zimmer et al. 2005](https://research-portal.st-andrews.ac.uk/en/publications/echolocation-clicks-of-free-ranging-cuviers-beaked-whales-ziphius/)). The Leatherback goes through the same branch (pre-existing).
3. **A shared claim has no source for this species.** `Negative-Buoyancy Freefall Saves ~50% O₂!` and `-50% O₂` show for the beaked whale (`ts/simEngine.ts:3562`), but its Science Claims Table has no row for them. The figure comes from seal studies.

### Should-Fix

4. **The glide line mixes a range with a median.** "Gliding silently into ~50–280 m water" (`ts/divers.ts:1917`) joins the 50–800 m range with the 280 m median.
5. **A squid-hunt line has no source.** "Squid Jet & Ink Burst / Bioluminescent Ink Defense" has no claims row.
6. **The Typical dive may run long.** The dive clock reads 84 min at hunt 2 of 3, but the claim gives a median dive of 58.9 min. Check the total length of a Typical dive.
7. **The frame rate drops in later chapters.** 85.9 % in Ch3 and 87.1 % in Ch4.
8. **The ideas index has broken links.** The two `plans/*/ideas.md` files hold 104 links to `file:///home/antigravity_users/...`, and none of them work on the home computer.

## Episode 23, Coral Spawning

**Should-Fix:**

- The Gemini intro says "with our Bull Sperm Whale" (same cause as dolphin item 1).
- The frame rate is 91.7 % in Ch3 and 89.2 % in Ch4.
- The Gemini header shows `8 m` while the HUD shows `7 m`.

Apart from these, it matched its spec on screen.

## Episode 10, Giant Larvacean

**Should-Fix:**

1. **The drawing contradicts the on-screen hook.** The narration says the house is "more than ten times its own length", but it is drawn about 5× the animal. The inner filter is drawn about 30 cm across, where the approved wording is "fist-sized".
2. The Gemini intro says "with our Bull Sperm Whale".
3. Ch4 runs at 89.6 % with a 50 ms frame, and the vampire squid sits half under the Story Dock.

## The four fixes on main

**Gemini expand shortcut (`T`):**

1. **Tab is hijacked while the drawer is open.** Plain Tab from anywhere on the page jumps into the chat input. Keyboard users can reach the HUD only with Shift+Tab, so the open drawer partly traps keyboard focus even though it is not a modal dialog.
2. **Overlays still stack.**
   - With the Field Guide or the `?` popover open, `G` opens Gemini underneath it, and `T` is then ignored.
   - After `?` then `G`, the first Esc closes the popover, the second does nothing visible, and the third closes Gemini.

**Callout and species guards:**

1. **The fix was built without a recorded approval.** The sign-off log in `DESIGN.md` still says the fix spec is **Exploring**, and no "Fix spec approved" is recorded before implementation.
2. **The species guard is too narrow.** It checks only the bluefin, and only text tables, so the runtime HUD leaks above got through. A per-diver test of the HUD and Gemini prompt text would catch them.

**Modern web guidance:**

1. **The cache version was never bumped.** `SHELL_CACHE` is still `v100`, while Diver C, Diver D, Episodes 23 and 24, and the Gemini fix all shipped since. Because the app serves cached files first and loads episode code only on demand, a returning installed-app user can get an old `cetaceanPack.js` with no dolphin code in it. The dolphin episode would then show a blank scene, with no error.
2. **The fact popup misses two accessibility basics.** It is `role=dialog`, but focus stays on `<body>` and it has no `aria-labelledby`.

Reduced motion works and gave no errors.

**Review skills rename:** I found no stale references. It is clean.

## Cross-cutting

- **New episodes can silently show the wrong content.** Several 24-deep ternary chains over `RareEpisodeId` fall back to Black Smokers (5 in `ts/app.ts`, 2 in `ts/ui/controllers.ts`, 1 in `ts/chatContext.ts`). If the next episode misses a branch, the code still compiles. Replacing each chain with a `Record<RareEpisodeId, …>` makes a missed branch a compile error.
- **Accessibility (pre-existing):**
  - The ocean canvas has no role or label.
  - Creature fact cards can only be opened with a mouse or touch.
  - The first Tab stop is the invisible (opacity 0) `Show HUD` button.

## Suggested order

1. Dolphin Must-Fix 1–5 before merging the branch. Item 4 means regenerating the Ch3 narration WAV.
2. Beaked whale Must-Fix 1–3 and bluefin Must-Fix 1–3, as one fix on `main`.
3. Bump `SHELL_CACHE`, and add a test that fails when shipped files change without a bump.
4. Widen the species guard to cover runtime text, and replace the ternary chains with `Record`s.
