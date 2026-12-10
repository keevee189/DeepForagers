# Fix Spec: Story Log as one story + bright Gemini drawer (`story-log-one-story`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-10 | Vijay picked mockup B ("I like B. It has what i was thinking about") |
| Implemented | Pending | | Commit (`fix(story-log-one-story): implemented`): |
| Archived | Pending | | |

- **Track:** `Both` (Track A for drawer open/close/focus, Track B for visual)
- **Governing standards:** [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md) §1.4 (Story Dock → Story Archive → Gemini Dive Story Log)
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
- Drawer frame: opaque ocean gradient with a thin aqua border (`#7fe3ff66`), so it sits with the scene and the dark Story Dock. No full-white panel.
- **Zone-tinted frame** (Vijay, Dec 10: "I like your idea of theming the chat based on the story. But lets keep the chat window bright and easy to read"). Frame, header band and progress strip follow the episode's zone ([`mockup-zone-frames.png`](mockup-zone-frames.png)):
  - Sunlight: frame `#14708f → #0b4866`, header `#1690ad → #1f9f93`, strip `#1a7d9a`
  - Twilight: frame `#1d3f7a → #122a55`, header `#2b5aa8 → #3a4fa0`, strip `#22488a`
  - Midnight and deeper: frame `#121a3a → #080d22`, header `#2a2f6b → #3b2d6e`, strip `#1a2350`
  - **One look per episode, whatever opened Gemini** (Vijay, Dec 10: "All of those experiences should be uniform in the UX for a given episode"). The three entry points are: the Gemini button (`btnGeminiFab`, `app.ts:861`), the Story Archive in the bottom Story Dock (`btnStoryArchive`, `app.ts:865`), and a creature/target fact card (`factAskForm` / `btnFactOpenDrawer`, `app.ts:1110–1118`). All three get the same frame colour, header, chips, input and bubbles.
  - Zone = the **scene's** zone, the one in the top zone pill (`zoneName`, `controllers.ts:774`), passed in by `app.ts` when the drawer opens. Never the tapped creature's own `zoneLabel` (`app.ts:3373`): a Midnight-zone creature seen in a Sunlight episode still gets the Sunlight frame. Also not `depthLabel` (it is "Rare Ocean Episode" for the Story Log).
  - Unknown zone falls back to Sunlight. Set it as a `data-zone` attribute on the drawer; colours live in CSS variables.
  - The story card, chips, input and Send button look the **same in every zone**: bright and easy to read. No dimming in deep zones.
- Header band: teal to sea-green (`#1690ad → #1f9f93`), white serif-style title, pale-yellow eyebrow. Portrait canvas kept, in a white ring.
- Progress strip: slightly lighter teal band (`#1a7d9a`), pale-aqua text, bar track `#ffffff26`.
- Only the story container is light: frosted pale aqua (`rgba(240,252,255,.94)`) with navy `#0b2a3d` titles and `#2b4a5a` body. The current beat sits on a near-white row.
- Accents: sunny yellow `#ffd84d`, sea green `#4fe08a`, coral `#ff7a59` (NOW badge). Send button is yellow to amber with navy text. Chips are white with an aqua border.
- Keep the existing font sizes and the 11/12pt toggle (`--gemini-chat-font-size`).

**2.2 One container with a timeline**
- Replace the stack of cards with one white rounded container headed "THE STORY SO FAR".
- Each beat becomes a row: a round icon dot (beat `icon`) on a vertical rail, then a small meta line (current `formatStoryEntryMeta` text), title, body. The rail is a yellow to green gradient line joining the dots.
- Current beat: soft mint highlight behind the row, glowing ring on its dot, coral "NOW" pill next to the meta line.
- Multiple beats in the same chapter stay as separate rows on the same rail (beats ≠ chapters).

**2.3 Progress strip and "coming up" (episodes only)**
- Under the header: "Chapter N of 4" + a progress bar filled to N/4 + the current beat's telemetry on the right (reuse its meta parts after the chapter, e.g. `92% Chg · 12 m`). N is parsed from the current beat's `Ch N/4` label; add an optional `chapter?: number` + `chapterCount?: number` to `StoryLogEntry` filled in `app.ts` where `timeLabel` is built (~`app.ts:3150–3300`), instead of parsing strings.
- If N < 4, a greyed last rail row with a dashed dot: "Chapter N+1 · Keep diving to find out what happens next". Generic text only, so nothing is spoiled and no new per-episode copy is needed.
- Hero dives (no chapters, `timeLabel` like `12 min`): no progress strip and no "coming up" row; the eyebrow and timeline still apply.

**2.4 Chat area**
- Remove the floating italic hint; put a short line "Gemini knows this whole story. Ask it anything." as the container's footer instead. Offline note goes there too.
- Chips and input as in 2.1.
- Story container sizes to content; the messages area scrolls as one, with the chat form pinned at the bottom (no dead gap when only 1–2 beats).
- After the user asks a question, Gemini replies appear below the story container as today, restyled to match (Gemini bubble pale aqua with navy text, user bubble teal with white text).

**2.5 Compact (minimized) drawer**
Today in the small corner drawer (~455×630) the title wraps to 5 lines, the header eats a third of the height, the 3 chips stack into 3 rows, and only Chapter 1 shows, so the NOW beat is hidden. See [`mockup-B-ocean-compact.png`](mockup-B-ocean-compact.png).
- Header: one line title with ellipsis (full title in `title` attribute), smaller portrait (40px ring), eyebrow + species line kept.
- Progress strip: "Ch N of 4" short form, telemetry stays on the same line.
- Earlier beats collapse to chapter label + title + "Read ▾" (tap to expand); the current beat is always expanded. In expanded mode all beats are expanded.
- On open, scroll so the NOW beat is in view (top of it visible), not the bottom of the list.
- Starter chips: one horizontal row that scrolls sideways, fading at the right edge, instead of wrapping.

**2.6 Same look for the regular Gemini chat**
Vijay, Dec 10: "I think we should be uniform". The regular Gemini chat (`openGeminiDrawer`, `controllers.ts:1283`, opened from a creature/target fact card) gets the same look, so both Gemini windows match. See [`mockup-fact-chat.png`](mockup-fact-chat.png).
- Same zone-tinted frame and header as 2.1, using the scene zone (not `data.depthLabel`; the old check at `controllers.ts:1313–1319` is replaced).
- Fact summary (`.gemini-fact-summary`): a light card at the top, bold lead phrase allowed if the summary already has one.
- Chat bubbles (`.gemini-msg-model`, `.gemini-msg-user`, `.gemini-msg-error`): Gemini = light story-paper bubble with navy text; user = teal bubble with white text; error = light coral card with dark red text. Read aloud / Replay buttons (`.gemini-msg-action-btn`) become small teal pills.
- Chips: one sideways-scrolling row (as 2.5), white with aqua border. Input and Send as 2.1.
- No change to what is sent to Gemini, the screenshot capture, streaming or speech.

**2.7 Unchanged**
- The warm-gold Story Archive button in the Story Dock (§1.4 "warm-gold Story Archive counter box") and its ghost-pill glide.
- What is passed to Gemini (`storyLog`, `buildSystemInstruction`).

**Files touched**
- `ts/ui/controllers.ts` (`openStoryLogDrawer` markup; `openGeminiDrawer` sets `data-zone`; message bubble classes)
- `ts/chatContext.ts` (`StoryLogEntry` gains optional `chapter`, `chapterCount`)
- `ts/app.ts` (fill `chapter`/`chapterCount` where Story Log entries are built; pass the scene zone at the three entry points)
- `styles.css` (Gemini drawer base styles, `.gemini-msg*`, chips, form; replace the Story Log theme block at 4313–4482)
- Tests that reference `.story-log-item` / `.story-log-*` classes (update selectors)

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** Font-size choice (11/12pt) and expanded state persist when the Story Log opens; missing `chapter` hides the progress strip rather than showing "Chapter 0".
- [ ] **Idempotency & Re-Entry:** Reopening the Story Log while it is open re-renders with the same scroll position at the current beat; closing restores the normal Gemini theme (`is-story-log` removed, chips/form visible).
- [ ] **History & Focus Hygiene:** No new history entries; focus behaviour as today (blur inside drawer on open/close).

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** §1.4 still holds: full chronological log, archive box stays warm-gold, Gemini context unchanged.
- [ ] **Factual claims & telemetry:** No new facts. Telemetry shown is the same `formatStoryEntryMeta` data.
- [ ] **Contrast:** story body text ≥ 7:1 on the story paper; labels on the teal frame ≥ 4.5:1.
- [ ] **Phone (390×844):** progress strip wraps telemetry under the bar; rail and dots shrink (24px dots); no horizontal scroll.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | In one episode, open Gemini from all three entry points (Gemini button, Story Archive, a creature) and confirm the same frame colour, including a creature whose own zone differs from the scene; in each zone ask one question (bubbles, Read aloud, error state); open Story Log in an episode (Ch 1, Ch 2, Ch 4) and on a hero dive, in both compact and expanded drawer; NOW beat visible on open; Gemini online and offline; ask one question |
| Local checkpoint commit (`fix(story-log-one-story): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/story-log-one-story` | | | |
| `/check-ui plans/fixes/story-log-one-story <base-branch> <url>` | | | Fresh build |

## 5. Open Questions for Vijay
1. ~~Zone-tinted frame~~ **Decided Dec 10:** frame follows the zone; the story card stays bright in every zone (see 2.1).
2. ~~Normal Gemini fact chat~~ **Decided Dec 10:** same look now, in this spec (see 2.6).
3. ~~"Coming up" row~~ **Decided Dec 10:** generic "Keep diving to find out what happens next" (Vijay: "lets go with your recommendation"). Real per-chapter teasers, if ever, are a separate copy spec.
4. **Story text tone** (shorter titles, fewer "!", linking words like "Then…"): out of scope here; worth a separate copy pass?
