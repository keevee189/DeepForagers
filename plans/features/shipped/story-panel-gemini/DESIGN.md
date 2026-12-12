# Feature Spec: One Gemini door in the story panel (`story-panel-gemini`)

> Made from `plans/fixes/FIX_TEMPLATE.md` (features use it with mockups). Replaces the earlier fix spec `plans/fixes/mobile-story-panel-headline` (never built), which is folded in here as Part B. Do not modify production code until signed off ("Fix spec approved").

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Spec | Approved | 2026-12-12 | Vijay: "Lets use both of these as use cases and build a mobile story panel case. Just fixing the panel text is still not a good product change. This together with that feels like a complete solution." Then Vijay: "fix spec approved". Scope finalized to Phase 1 (Part A + Part B + Kame icon); Phase 2 (Meet Kame card, say-my-name clip, drawer footer & Settings legal line) split into [`plans/fixes/meet-kame/DESIGN.md`](../../../fixes/meet-kame/DESIGN.md) per Vijay ("yes and can we record 1 as a 'fix'"). |
| 2a — Build & Polish | Done | 2026-12-12 | Phase 1 (`e923ed8`) + landscape/portrait & focus fixes (`ef82444`). |
| 2b — Checkpoint & Review | PASS | 2026-12-12 | Commit (`feat(story-panel-gemini): implemented`): `ef82444`. Both `/check-code` and `/check-ui` passed. |
| Archived | Implemented | 2026-12-12 | Archived to `plans/features/shipped/story-panel-gemini/` per Vijay ("verified, archive it"). |

- **Track:** `Track A — UI / Routing / State`
- **Governing standards:** none (DOM story dock + Gemini drawer entry; no canvas changes).
- **Mockups:** `mockup-story-panel-gemini.png` (phone today vs merged, phone fly-in, desktop; the sparkle in it is a placeholder for the turtle) and `guide-icon-turtle.png` (chosen icon is option 2, gold rims).

## 1. Problem & Root Cause
Two problems, one root: the bottom of the screen has two doors into the same Gemini drawer plus a story panel that is too big on phones.

**A. Duplicate Gemini entry points.** The bottom-right Gemini button (`#btn-gemini-fab`, `index.html:~764`, `styles.css:4072`) and the archive box in the story panel (`#btn-story-archive`, `index.html:~561`) both open the Gemini drawer, which since `story-log-one-story` looks identical either way. They differ only in what they send (`app.ts:1045-1053`):
- Gemini button: `openGeminiDrawer(undefined, _buildLiveSceneFactData())`, which attaches a scene screenshot (`controllers.ts:1489`) but no story.
- Archive box: `openStoryLogDrawer(getFullStoryLog(), _buildStoryLogFactData())`, which attaches the story so far but no screenshot (`controllers.ts:1558`).
Users see two buttons, and neither gets the full context.

**B. Story panel on phones** (Vijay's Pixel 10 screencast, Dec 11):
1. Covers the bottom 25-33% of the screen; the hero swims behind it.
2. Height jumps every chapter (no fixed height; grows with `.story-text`).
3. A 5-7 line paragraph at 0.8rem (`styles.css:5542`) nobody can read mid-dive; the narrator speaks it and the Story Log keeps it.
4. Archive box overlaps the paragraph; the panel stops short of the right edge to make room for the Gemini button (`styles.css:7695`, `right: 58px`).

## 2. Proposed Change & Files Touched

### Part A — Merge the two doors (all screen sizes)
1. **Remove the corner Gemini button** from the live scene. The archive box's slot in the story panel becomes a **Gemini icon**: the gold round button showing our turtle guide Kame (D10, D12), not Google's logo, about 48px on phones and 52px on desktop, at the panel's right edge, vertically centered.
2. **Count stays** as a small badge on the icon (bottom-right, keeping the top-right sparkle and Kame's head unobstructed), showing archived beats as today (`_syncStoryArchiveBadge`, `controllers.ts:537`).
3. **Fly-in goes to the icon.** The existing ghost-pill animation (`_animateStoryToArchive`, `controllers.ts:555`) targets the Gemini icon, and `_pulseStoryArchiveBox` becomes a soft gold pulse on it.
4. **Glow:** a barely visible steady glow at rest (Vijay: "super subtle... almost non existent"), plus a short brighter pulse when a beat lands. Drop the FAB's 4.2s breathing animation. No pulse under `prefers-reduced-motion` (badge count change only).
5. **One click, full context.** Clicking the icon opens the Story Log drawer (full chat by default) with the story so far **and** a scene screenshot captured at click time, so "what's that fish?" questions still work. Implementation: `openStoryLogDrawer` gains the screenshot capture that `openGeminiDrawer` does today, and uses the live-scene fact data for the chat snapshot.
6. **Story first.** The icon is enabled as soon as the dive has a story beat. Today the first beat is set when the dive starts, so `getFullStoryLog()` is non-empty from the start and the icon is never disabled during a dive (count badge shows 0 until the first chapter is archived). Before a dive starts the story panel is not shown, so no special case is needed.
7. **Shortcut G** clicks the merged icon (`app.ts:1628-1644` checks `btnGeminiFab`; point it at the new button).
8. **Gemini unavailable** (offline or `geminiEnabled` false, `app.ts:887-900`): today the FAB hides but the archive box still opens a read-only Story Log. Keep that: the icon switches to the plain archive look (no sparkle, no glow) and still opens the Story Log, with the chat input hidden as today.
9. **Intro pills (`story_log`).** The drawer's starter chips (`_setStarterChips(getStarterChips(snapshot))`, `controllers.ts:1621`, built in `ts/chatContext.ts`) lead with `"Tell me more!"` followed by short, kid-friendly questions without Latin species names (D9).
10. **Other doors unchanged:** the creature fact card's Ask bar and the Ask Out Loud mic keep working as now. On phones the mic stays floating above the panel's left edge (`styles.css:7701`), so the dock reads mic-left (talk to Gemini) and Gemini-right (read and chat).
11. **Sign-in dependency:** when `google-sign-in` lands (all Gemini use signed-in only), the merged icon follows that spec's locked state; signed out it still opens the read-only Story Log.
12. **HUD obstacles:** replace `.gemini-fab` in `HUD_OBSTACLE_SELECTORS` (`ts/ui/controllers.ts:3870`) with the story panel, so canvas callouts keep avoiding the bottom-right.

### Part B — Headline-only story panel on phones
Phones only: `@media (max-width: 768px), (max-height: 600px)` (landscape phones included, D3). Desktop keeps the full paragraph.
1. Hide `.story-text` on phones. It is still set (`controllers.ts:511`) and still reaches the Story Log.
2. **Fixed-height card** (about 96px at 412px wide; tune in 2a). Height never changes between chapters, including when the voice Q&A panel is up (overlaps the open Must-Fix in `ask-out-loud-ui-polish`; whichever lands second keeps this rule).
3. Layout: icon left; kicker (`.story-phase`) + progress dots on top; `.story-title` below, clamped to 2 lines with ellipsis; Gemini icon right. The panel now spans the full width (`right: 10px`), since there is no corner button to dodge.
4. **Only the Kame icon opens the drawer** (D1 updated 2026-12-12): tapping the rest of the card does not open the drawer, avoiding accidental taps while kids read and any confusion with progress dots. Taps on the mic button keep their own behavior.
5. No "Full Chat →" nudge: the glowing Gemini icon replaces it (supersedes the old spec's D2).

### Files
`index.html` (remove `#btn-gemini-fab`, restyle archive button as the Gemini icon), `styles.css` (remove FAB rules incl. phone overrides at `:5576` and `:7699`, new icon + glow + badge, phone headline block), `ts/app.ts` (one click handler, G shortcut, availability toggle), `ts/ui/controllers.ts` (screenshot in `openStoryLogDrawer`, fly-in target, card tap), HUD obstacle list, related tests that reference `btn-gemini-fab`.

### Decisions
- D1 (Vijay, 2026-12-12, updated from 2026-12-11) Only the Kame icon opens the drawer (not tapping anywhere on the card), so kids don't open it accidentally while reading or tapping near progress dots.
- D3 (Vijay, 2026-12-11) Landscape phones get the headline-only rule.
- D4 (Vijay, 2026-12-12) Story-based chat is the default; the merged door sends story + screenshot.
- D5 (Vijay, 2026-12-12) Gemini door is available once the story has started.
- D6 (Vijay, 2026-12-12) Super-subtle steady glow; pulse on arrival.
- D7 (Vijay, 2026-12-12) Keep the count.
- D8 (Vijay, 2026-12-12) Use our own sparkle for now.
- D9 (Vijay, 2026-12-12, updated in 2a) Intro pills for `story_log` are short, kid-friendly questions (`"Tell me more!"`, `"Depth, O₂ & pulse?"` / `"Why in this order?"`, `"Energy-saving trick?"` / `"Coolest physics?"`) without the Latin species name on the chip (kept in `snapshot.name` so Kame can mention it in the reply).
- D10 (Vijay, 2026-12-12) Guide icon: the green sea turtle with gold-rim glasses and a small sparkle on a gold disc (option 2 in [guide-icon-turtle.png](./guide-icon-turtle.png)). Rejected: turtle with round wire glasses, octopus (half-rim or round rims). Why: "he looks so cute and smart". It is our own mark, so it also answers the "not official Google" icon item below. Final art in 2a from the sketch; enlarge the head slightly and thicken the glasses rims so they still read at 48px, keep the count badge at the bottom-right so the top-right sparkle stays unobstructed, and keep it visibly different from well-known film turtles.
- D11 (Vijay, 2026-12-12) "Gemini" is said in plain text, not by the icon or the name: hover/tooltip `"Ask Kame (KAH-meh) · a Gemini-powered chat (G)"` (Vijay, 2026-12-12) and screen-reader label `"Ask Kame, a Gemini-powered chat"` (no phonetic spelling, so screen readers don't read it out letter by letter). *(Follow-up in [`plans/fixes/meet-kame/DESIGN.md`](../../../fixes/meet-kame/DESIGN.md): chat footer `"Powered by Google Gemini · Gemini can make mistakes"`, drawer header carrying Kame's name, and Settings legal line `"Gemini is a trademark of Google LLC"`.)*
- D12 (Vijay, 2026-12-12) The guide is named **Kame** (Japanese for "turtle", say "KAH-meh"). *(Follow-up in `plans/fixes/meet-kame/DESIGN.md`: drawer header `"Kame, the sea sage"`, D13 `"Meet Kame"` card, and D14 `"🔊 KAH-meh"` say-my-name clip.)*

### Future work: a "Gemini-based, not official Google" logo
Vijay wants a mark that clearly says "uses Gemini" without looking like an official Google Gemini product. What Google's public guidance says (checked 2026-12-12):
- Google's product co-branding guidance for API-based products: "Use plain text", use "specific language that's clear about how the API is used and doesn't overstate the relationship", use product icons "only when necessary" so "it doesn't seem like this is coming from Google", and don't imply "an endorsement, affiliation, or official partnership". When Google trademarks are used, add a legal line (from Google's Legal line generator), e.g. in the footer or About.
- The Gemini API Additional Terms have no logo or attribution-badge clause.
- There is no public "Built with Gemini" badge for API developers.

Original proposal (icon decided as D10, wording D11, name D12):
1. **Icon:** keep our own mark and make it clearly ours, not a copy of Google's 4-point gradient Gemini star. For example, our gold sparkle combined with a wave or bubble shape. Our current sparkle is close to Gemini's star shape, so that is the main risk to fix.
2. **Words do the "Gemini" part, in plain text:** drawer header "Marine Guide · answers by Google Gemini"; tooltip and screen-reader label "Ask the Marine Guide (Gemini)".
3. **Legal line** in Settings or About: "Gemini is a trademark of Google LLC." Generate the exact text with Google's Legal line generator.
4. Never use Google's official Gemini logo file.
- Optional one-time first-launch hint pointing at the icon.
- **Pre-launch (only if the app goes public):** trademark search for "Kame" in software, education and games classes (USPTO trademark search + WIPO Global Brand Database). Fallback full name "Kame the Sea Sage". Final Kame art must stay visibly different from famous turtles (Crush, Ninja Turtles, Squirtle, Franklin, Dragon Ball's Turtle Hermit).

Sources: https://partnermarketinghub.withgoogle.com/brands/google/use-cases/product-co-branding/ , https://ai.google.dev/gemini-api/terms-archive/terms_12_18_25

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** N/A — no new flags or stored settings.
- [x] **Idempotency & Re-Entry:** Replaying a chapter or re-entering an episode resets the badge with `resetStoryArchive` and keeps the icon enabled once the first beat shows; pressing G with the drawer open still closes it.
- [x] **History & Focus Hygiene:** `G` shortcut and Kame icon use one open path (no extra history entries); focus returns to the icon when the drawer closes; hidden `.story-text` is never focusable.

### Track B — Visual, Simulation & Standards Retrofit
N/A — no canvas or episode content changes (only the HUD obstacle selector list).

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (442/442) | 2026-12-12 | Verified after final code edits on `ef82444`. |
| Live browser check (`1280×800`, `390×844`, `412×915`, one landscape phone): no corner button; icon opens drawer with story + screenshot; badge counts; fly-in lands on icon; phone card height identical across 5+ chapters; title clamps at 2 lines; G shortcut; offline shows plain archive look | PASS | 2026-12-12 | Verified at `1280×800`, `390×844`, and `844×390` (`0` console/page/network errors). |
| Local checkpoint commit (`feat(story-panel-gemini): implemented`) | `ef82444` | 2026-12-12 | Clean tree. |
| `/check-code 20261212 plans/features/story-panel-gemini` | PASS | 2026-12-12 | Reviewed `e923ed8`, fixes verified at `ef82444`; deferred: Phase 2 Meet Kame card/clip/footer split to `plans/fixes/meet-kame/DESIGN.md`. |
| `/check-ui plans/features/story-panel-gemini 20261212 http://localhost:8123` | PASS | 2026-12-12 | Reviewed `e923ed8`, fixes verified at `ef82444`; deferred: none. |

## Appendix K — "Meet Kame" card
Moved to [`plans/fixes/meet-kame/DESIGN.md`](../../../fixes/meet-kame/DESIGN.md).

