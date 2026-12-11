# Fix Spec: Story Log as one story + bright Gemini drawer (`story-log-one-story`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-10 | "fix spec approved" — Mockup B + 6 refinements locked |
| 2a — Build & Polish | Done | 2026-12-11 | Implemented (`e518ff4`) + polish through `486ac3b` |
| 2b — Checkpoint & Review | PASS | 2026-12-11 | Commit (`486ac3b`): `/check-code` PASS, `/check-ui` PASS |
| Archived | Done | 2026-12-11 | Vijay: "story-log-one-story is now archived"; moved to plans/product-features/shipped/story-log-one-story |

- **Track:** `Both` (Track A for drawer open/close/focus, Track B for visual)
- **Governing standards:** [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md) §1.4 (Story Dock → Story Archive → Gemini Dive Story Log)
- **Mockups:** [`mockup-B-ocean-in-episode.png`](mockup-B-ocean-in-episode.png) (chosen look, expanded drawer, placed in a real episode screenshot); [`mockup-B-ocean-compact.png`](mockup-B-ocean-compact.png) (compact drawer); [`mockup-B.png`](mockup-B.png) (layout reference, light frame not chosen). Story text in mockups is illustrative only.

## 1. Problem & Root Cause
Vijay (Dec 10): the Dive Story Log "looks kinda dark and depressing" and reads as many single messages instead of one story.

- `ts/ui/controllers.ts:1368` `openStoryLogDrawer` renders each beat as its own `article.story-log-item` card, with a meta row (`formatStoryEntryMeta`, `ts/chatContext.ts:1694`), title and text.
- `styles.css:4313–4482` "WARM GOLD DIVE STORY LOG DRAWER THEME": near-black glass (`rgba(4,18,37,.94)`), body text in `--text-secondary` (grey on navy), cards at `rgba(255,246,223,.045)`. Low contrast and low colour make it feel dim.
- Chapter progress is only in the meta text (`Ch 2/4 · …`), so the reader has no sense of where they are in the story or what's next.
- The italic hint (`controllers.ts:1486`) floats in a large empty gap above the chips.

## 2. Proposed Fix & Files Touched
Restructure the drawer in Story Log mode (`.gemini-drawer.is-story-log`) and give the whole Gemini drawer, including the regular fact chat (2.6), the same bright, zone-tinted look. No story copy changes (titles/text stay as each episode writes them).

**2.1 Ocean frame + light "story paper" (whole Gemini drawer)**
- Vijay chose the ocean-framed version (Dec 10: "I like the ocean background. Feels like a better fit"). See [`mockup-B-ocean-in-episode.png`](mockup-B-ocean-in-episode.png).
- Drawer frame: opaque ocean gradient with a thin luminous border, so it sits with the scene and the dark Story Dock. No full-white panel.
- **Zone-tinted frame (vibrant in every zone, never near-black/gothic):** Frame, header band, progress strip, and a barely-there 2–3% paper tint follow the live scene's depth zone (see [`mockup-zone-frames.png`](mockup-zone-frames.png), with Midnight lifted into bioluminescent indigo so it avoids near-black gloom and white-on-black glare):
  - **Sunlight (`surface` / `sunlight`):** frame `#14708f → #0b4866`, header `#1690ad → #1f9f93`, strip `#1a7d9a`, border `#7fe3ff66`, story paper `rgba(242, 252, 255, 0.96)`
  - **Twilight (`twilight`):** frame `#1d3f7a → #122a55`, header `#2b5aa8 → #3a4fa0`, strip `#22488a`, border `#8cb8ff66`, story paper `rgba(243, 247, 255, 0.96)`
  - **Midnight & deeper (`midnight` / `abyssal` / `hadal`):** frame `#222c68 → #161d4a`, header `#3a469c → #583da8`, strip `#2d377a`, border `#9eb8ff66`, story paper `rgba(245, 243, 255, 0.96)`
  - **One look at any moment, whatever opened Gemini:** All three entry points — Gemini FAB (`btnGeminiFab`, `app.ts:977`), Story Archive in the Story Dock (`btnStoryArchive`, `app.ts:981`), and creature/target fact cards (`factAskForm` / `btnFactOpenDrawer`, `app.ts:1240–1248`) — get the exact same frame colour, header, chip switcher, input, and bubbles. On vertical-diving experiences (Hero Divers / multi-zone episodes), the drawer deepens smoothly with the scene's live depth zone (`Sunlight → Twilight → Midnight`) while staying identical across all three entry points at that moment.
  - **Zone lookup:** Map directly from `getZoneForDepth(depthM).id` (never string-parsing `zoneName`, which overrides surface labels like `"Antarctic Pack Ice"`, and never using a tapped creature's own `zoneLabel` or `depthLabel`). Unknown zone falls back to `sunlight`. Set as `data-zone="sunlight|twilight|midnight"` on `#gemini-drawer`; colours live in CSS custom properties.
  - Story paper, chips, input, and Send button stay bright and easy to read in every zone (> 10:1 navy `#0b2a3d` / `#2b4a5a` ink on story paper; no dimming in deep zones).
- **Header band:** Zone-tinted gradient, crisp white title, high-contrast pale-yellow eyebrow (`YOUR STORY WITH GEMINI` in Story Log mode; `GEMINI MARINE GUIDE` in regular fact chat). Circular portrait frame with white ring (`object-fit: contain` / aspect-safe framing so wide `96×64` species aren't distorted).
- **Compact header controls (3 circles, not 4):** Collapse the old two-button `A | A` font-size pill into **one single `A` toggle button** (`11pt ↔ 12pt`, `aria-pressed` when `12pt`, clear tooltip + active highlight) alongside `Expand` and `Close` (`×`). Frees ~36px of title room in compact/mobile views. Use deepened translucent circle fills/borders so white icons and eyebrow text comfortably clear WCAG 4.5:1 even on the bright Sunlight header.
- **Progress strip:** Zone-tinted band directly under the header, pale-aqua text, bar track `#ffffff26`, yellow→green fill.
- **Drawer sizing (no dead ocean void):** Compact mode hugs content (`height: auto`, up to `min(560px, calc(100vh - 92px))`). Expanded mode widens immediately to `min(808px, calc(100vw - 36px))` and grows smoothly from a comfortable `min-height: 460px` up to `calc(100vh - 88px)` as beats and conversation fill it (no half-empty full-screen slab on Chapter 1 or fresh fact chat).
- **Accents:** Sunny yellow `#ffd84d`, sea green `#4fe08a`, coral `#ff7a59` (`NOW` badge). Send button is yellow-to-amber with navy `#0b2a3d` text.
- Keep the existing font-size preference (`localStorage` `deepforagers.geminiFontSize`, `11` / `12` via `--gemini-chat-font-size`).

**2.2 One container with a timeline**
- Replace the stack of cards with one rounded light "story paper" container headed `THE STORY SO FAR`.
- Each beat becomes a row: a **crisp white circular dot with a bold colored border ring** (sunny gold ring for past beats; glowing sea-green ring + soft halo for `NOW`) carrying the beat's `icon` on a yellow→green vertical gradient rail — preventing yellow/green emojis (`⚡`, `🔋`) from vanishing against solid colored circles.
- Next to the dot: small meta line (current `formatStoryEntryMeta` text), title, and body.
- **Lightweight science-number highlighter (display-only):** Pure visual formatter on rendered `.story-log-text` wraps quantitative measurements with units (`15 µV`, `200 V`, `100%`, `2,400 m`, `380°C`, `165 PSU`, `12 bpm`, `241 atm`, `km/h`, `ms`, etc.) in subtle tinted pill spans (tight unit-only regex, never highlighting bare prose numbers and never altering raw `entry.text` or the payload sent to Gemini).
- Current beat: soft mint highlight behind the row, glowing sea-green dot ring, coral `NOW` pill next to the meta line.
- Multiple beats in the same chapter stay as separate rows on the same rail (beats ≠ chapters).

**2.3 Progress strip and "coming up" (episodes only)**
- Under the header: `Chapter N of 4` (or `Ch N of 4` in compact mode) + progress bar filled to `N/4` + the current beat's telemetry on the right (reusing meta parts after the chapter). Add optional `chapter?: number` and `chapterCount?: number` to `StoryLogEntry`, filled in `ts/app.ts` where `timeLabel` is built, instead of string-parsing.
- If `N < 4`, append a muted last rail row with a dashed `?` dot: `Chapter N+1 · Keep diving to find out what happens next`. Generic text only so nothing is spoiled and no per-episode copy changes are needed.
- Hero dives (no chapters, `timeLabel` like `12 min`): no progress strip and no "coming up" row; the eyebrow and timeline still apply.

**2.4 Chat area & 1-expanded `(2)` `(3)` starter-chip switcher**
- **Footer invite:** Remove the floating dark-glass italic hint; place a clean, inviting footer line inside the bottom of the story paper (`"✦ Gemini knows this whole story — pick a question below or ask anything."`, or the offline note when Gemini is offline). In regular fact chat, show a compact welcoming prompt card below the fact summary that disappears on the first user message.
- **Starter-chip switcher (same layout in both Story Log and regular fact chat, placed right above the input bar):**
  - Instead of wrapping 3 long 45-character sentences into 3 rows or clipping them behind a sideways scroll fade, render **one expanded active question pill + two compact numbered tabs** in fixed spatial order:
    - Initial state: `[ ✨ Question 1  ↗ ]  (2)  (3)`
    - Clicking `(2)`: `(1)  [ ✨ Question 2  ↗ ]  (3)`
    - Clicking `(3)`: `(1)  (2)  [ ✨ Question 3  ↗ ]`
  - Only clicking the **expanded pill** (clearly marked with an `↗` / send cue) submits that question to Gemini; clicking a numbered tab smoothly animates an accordion transition (`0fr ↔ 1fr` on `.gemini-chip-body`) that contracts the previous pill back to its circle and expands the selected question in place without sending.
  - Allow clean 2-line wrap inside the expanded pill on narrow (`390px`) screens so full questions are never truncated.
  - After a chip is sent, mark its number with a subtle `✓` and automatically expand the next unasked chip (e.g., sending `#1` advances to `(1✓) [ Question 2 ↗ ] (3)`).
- **Messages & bubbles (uniform across Story Log and fact chat):**
  - The story container / fact summary and conversation messages scroll together as one area, with the chip switcher and chat form pinned at the bottom.
  - **User bubble (`.gemini-msg-user`):** Warm sunlit gold (`#ffe9a8`) with crisp navy (`#0b2a3d`) text — pops cleanly against Sunlight teal, Twilight sapphire, and Midnight indigo frames and ties directly into the sunny yellow Send button.
  - **Gemini bubble (`.gemini-msg-model`):** Light story-paper bubble with navy `#0b2a3d` text.
  - **Error bubble (`.gemini-msg-error`):** Light coral card with dark red text.
  - **Turn action buttons (kept on the turn they act on):**
    - Gemini reply gets a labeled teal pill (`🔊 Read aloud` / `⏹ Stop`) neatly tucked inside the bottom-left of its paper bubble (when browser speech is supported).
    - User question turn keeps its `Copy` and `Replay` icon pills, restyled as crisp high-contrast frosted pills beside the warm-gold user bubble.

**2.5 Compact (minimized) drawer**
Today in the small corner drawer (`404×560`) the title wraps to multiple lines, the header eats a third of the height, the 3 chips stack into 3 rows, and Chapter 1 pushes the `NOW` beat out of view. See [`mockup-B-ocean-compact.png`](mockup-B-ocean-compact.png).
- Header: one-line title with ellipsis (full title in `title` attribute), smaller circular portrait (`40px` ring), single `A` toggle button (3 header circles total), eyebrow + species/meta line kept.
- Progress strip: `Ch N of 4` short form, telemetry stays on the same line.
- **Smart beat collapsing:**
  - When there are **≤ 2 beats**, keep both expanded by default even in compact mode (instant "one story" feel, no unnecessary click).
  - When there are **3+ beats** in compact mode, collapse earlier beats to chapter meta + title with a subtle inline `▸` / `▾` chevron on the right of the header line (making the **whole beat row clickable/focusable** — no extra `"Read ▾"` line underneath); the `NOW` beat is always expanded. In expanded mode all beats are expanded.
- **Gentle scroll-to-NOW on open:** Only scroll if the `NOW` beat is out of view, leaving ~`28px` of the previous beat peeking above so the reader immediately sees earlier story context.

**2.6 Same look for the regular Gemini chat & creature Fact Card (`#fact-popup`)**
Vijay, Dec 10: "I think we should be uniform". Both the regular Gemini chat (`openGeminiDrawer`, `controllers.ts:1308`, opened from the Gemini FAB or a creature/target fact card) and the creature/target Fact Card (`#fact-popup`, `showFactPopup`) get the exact same zone-tinted ocean frame, header band, light paper card, and Ask Gemini controls. See [`mockup-fact-chat.png`](mockup-fact-chat.png).
- Same zone-tinted frame and header as 2.1, using `getZoneForDepth(depthM).id` (replacing the old `data.depthLabel` check at `controllers.ts:1338–1344` and setting `data-zone` on `#fact-popup`).
- `#fact-popup`: zone-tinted header with circular emoji badge, light `.fact-paper` card with `#123346` body text and warm sunlit interaction box, bright `3 quick ideas →` pill, white input, and sunny yellow-to-amber `Ask` button.
- Fact summary (`.gemini-fact-summary`): light story-paper card at the top, followed by messages, then the `1-expanded (2) (3)` chip switcher, then the input + Send form (same visual order as Story Log mode).
- Bubbles and action buttons as in 2.4.
- No change to what is sent to Gemini, screenshot capture, streaming, or speech synthesis.

**2.7 Unchanged**
- The warm-gold Story Archive button in the Story Dock (§1.4 "warm-gold Story Archive counter box") and its ghost-pill glide.
- What is passed to Gemini (`storyLog`, `buildSystemInstruction`), keyboard shortcuts (`G`, `Esc`), and `#btn-gemini-send` → `#gemini-chat-input` Tab wrapping.

**Files touched**
- `index.html` (single `A` font-size toggle button `#btn-gemini-font-toggle`, `#gemini-eyebrow-text` span, `#gemini-story-progress` strip element)
- `ts/ui/controllers.ts` (`openStoryLogDrawer` single-paper timeline + smart collapse + science-number display highlighter; `openGeminiDrawer` + `data-zone`; 1-expanded `(2)` `(3)` chip switcher; labeled `Read aloud` pill inside Gemini bubble; single `A` font toggle)
- `ts/chatContext.ts` (`StoryLogEntry` gains optional `chapter`, `chapterCount`; pure helper for science-unit display tokenizing / zone-theme mapping if shared)
- `ts/app.ts` (fill `chapter`/`chapterCount` where Story Log entries are built; pass live scene `zoneId` from `getZoneForDepth(depthM).id` at the three entry points; wire `#btn-gemini-font-toggle`)
- `styles.css` (zone-tinted drawer tokens for `sunlight` / `twilight` / `midnight`, compact/expanded auto-grow sizing, story-paper timeline + white emoji rings, 1-expanded chip switcher, warm-gold user bubble + paper Gemini bubble + action pills; replace the old dark Story Log block at `4318–4488`)
- `tests/` (unit tests for zone mapping, science-number display highlighter, chip switcher logic; update any DOM selectors if affected)

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** Font-size choice (`11`/`12pt` in `localStorage`) and expanded state persist cleanly; missing `chapter` hides the progress strip rather than showing "Chapter 0"; unknown `zoneId` falls back to `sunlight`.
- [x] **Idempotency & Re-Entry:** Reopening the Story Log refreshes cleanly with the `NOW` beat visible (gentle peek above); closing restores normal drawer state (`is-story-log` removed, progress strip hidden, chips/form restored); clicking `(1)`/`(2)`/`(3)` switches active chip without sending.
- [x] **History & Focus Hygiene:** No new history entries; focus blurs out of drawer on open/close; `#btn-gemini-send` `Tab` still wraps cleanly to `#gemini-chat-input` (`tests/ui/smoke.ui.ts`).

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** §1.4 still holds: full chronological log, archive box stays warm-gold, Gemini context unchanged.
- [x] **Factual claims & telemetry:** No new facts; science-number highlights are purely visual tokens over existing text. Telemetry shown is the same `formatStoryEntryMeta` data.
- [x] **Contrast:** Story paper & bubble ink ≥ 7:1 (`#0b2a3d` / `#2b4a5a` on tinted paper & `#ffe9a8` user bubble); header controls & labels ≥ 4.5:1 across Sunlight, Twilight, and Midnight frames.
- [x] **Phone (`390×844`):** Progress strip wraps telemetry cleanly under the bar; timeline dots shrink cleanly (`24px` white discs); expanded starter chip wraps to 2 lines cleanly with `(2)` `(3)` beside it; zero horizontal overflow.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-11 | 427/427 tests across 61 suites (`486ac3b`) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-11 | Verified via `/check-ui` across 3 entry points, 3 depth zones, compact/expanded Story Log, Hero Dive, chip switcher, `A` toggle, `#fact-popup` + `T`, `390×844` layout, `G`/`Esc`/`Tab` |
| Local checkpoint commit (`fix(story-log-one-story): implemented`) | Done | 2026-12-11 | `e518ff4` + follow-up polish commits through `486ac3b` |
| `/check-code 20261210 plans/fixes/story-log-one-story` | PASS | 2026-12-11 | Reviewed `486ac3b`; Must-Fix: 0; deferred: none (2 non-blocking Should-Fix test items noted) |
| `/check-ui plans/fixes/story-log-one-story 20261210 http://localhost:8124` | PASS | 2026-12-11 | Reviewed `486ac3b` (built from `486ac3b`); Must-Fix: 0; deferred: none |

## 5. Settled Decisions & Deferred Notes
1. ~~Zone-tinted frame~~ **Decided Dec 10:** Live scene zone via `getZoneForDepth(depthM).id`; Midnight lifted to vibrant bioluminescent indigo (`#222c68 → #161d4a`) + subtle 2–3% paper tint per zone (2.1).
2. ~~Normal Gemini fact chat~~ **Decided Dec 10:** Uniform look & layout across all 3 entry points (2.6).
3. ~~"Coming up" row~~ **Decided Dec 10:** Generic `"Keep diving to find out what happens next"` (2.3).
4. ~~Starter chips~~ **Decided Dec 10:** 1-expanded active pill + numbered `(2)` `(3)` switcher in spatial order, `↗` send cue, auto-advance with `✓` (2.4).
5. ~~Header controls & sizing~~ **Decided Dec 10:** Single `A` toggle (`11pt ↔ 12pt`) for 3 header circles; grow-as-you-chat expanded height; warm sunlit-gold user bubbles (2.1, 2.4).
6. ~~Timeline & compact ergonomics~~ **Decided Dec 10:** White emoji discs with bold colored rings; display-only science-number highlighter; ≤ 2 beats stay expanded in compact mode, 3+ collapse via whole-row click + `▸`/`▾`; gentle scroll-to-NOW with context peek; `Read aloud` pill inside Gemini bubble, `Copy`/`Replay` kept on user turn (2.2, 2.4, 2.5).
7. **Deferred (separate pass if desired):** Per-episode story copy tone (shorter titles, fewer `"!"`, linking words).
