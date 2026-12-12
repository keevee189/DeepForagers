# Feature Spec: Tap Kame to chat, hold Kame to talk (`kame-hold-to-talk`)

> Made from `plans/fixes/FIX_TEMPLATE.md` (features use it with mockups). Phase 3 of the Story Dock clean-up: builds on `plans/features/shipped/story-panel-gemini` (built, reviewed and archived into `20261212` at eb7ebd0). Its Phase 2 was split into the fix `plans/fixes/meet-kame` (Exploring). Do not modify production code until signed off ("Fix spec approved").

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Spec | Exploring | 2026-12-12 | Separate follow-up feature (Vijay: "we will have this as a separate follow up feature. After all we are changing the feature definition"). Vijay: "What if we merge the mic and Kame together. 1. click or tap on kame to go to a text chat with gemini 2. hold to kame for an audio conversation. Also, inside the gemini chat, we can have a mic for hold to talk. UI gets even cleaner." |
| 2a — Build & Polish | Pending | | |
| 2b — Checkpoint & Review | Pending | | Commit (`feat(kame-hold-to-talk): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State`
- **Depends on:** `story-panel-gemini` (Kame icon in the story panel), `ask-out-loud` (Gemini Live voice, adult check), and later `google-sign-in` (locked state).
- **Supersedes:** the open phone-mic placement question in `plans/fixes/ask-out-loud-ui-polish` (the separate mic button goes away).
- **Mockup:** `mockup-kame-hold-to-talk.png` (1 mic badge, 2 first-time hint, 3 holding/listening, 4 mic inside the chat).

## 1. Problem
After story-panel-gemini, the dock still has two Gemini controls: Kame (read/chat) on the right and the Ask Out Loud mic (`#voice-mic-wrap`, `index.html:~469`, phone position floating above the panel at `styles.css:~7701`) on the left. Both talk to the same guide. One control is cleaner, and on phones it frees the space above the panel's left edge.

## 2. Proposed Change
1. **One Kame control, two gestures.**
   - **Tap** (released in under ~300 ms): opens the Kame chat, exactly as in story-panel-gemini.
   - **Hold** (300 ms or longer): starts a voice question with Gemini Live, reusing the existing push-to-talk flow in `ts/voiceDock.ts` (pause story, listen, answer, resume). Release ends the question, as with the mic today.
   - Remove the separate dock mic (`#voice-mic-wrap`) and its phone float rules. The voice Q&A panel inside the story card stays.
2. **Mic badge only when voice is on (D1).** When an adult has turned voice on (Ask Out Loud settings), Kame shows a small mic badge in the bottom-left corner; the chapter count stays top-right. When voice is off, locked, offline, or signed out, there is no badge and hold behaves like tap. No "locked" surprise from a hidden gesture.
3. **First-time hint (D2).** The first time Kame appears with voice on, a small bubble "Tap to chat · Hold to talk" shows **above** the icon (not below: on phones the icon sits at the screen's bottom edge) for 3 seconds, then fades. Shown once per device (localStorage flag).
4. **Instant press feedback (D3).** As soon as a finger or mouse is down, a cyan ring starts filling around Kame; at 300 ms it completes and the panel switches to "Kame is listening · story paused" with the waveform. If released early and voice is on, the chat opens normally; a tiny "Hold longer to talk" nudge appears only if the user does two short taps within a few seconds after the hint has been shown (tune in 2a).
5. **Mic inside the chat (D5).** The Kame chat gets a hold-to-talk mic button next to the text box, using the same voice flow; hidden when voice is off. The mic and send share one button (D6).
6. **Keyboard: one key, K (D4).** Tap K = open/close chat, hold K = talk. K is unused today. Retire G (`app.ts:~1628`) and V (`voiceDock.ts:332,353`, `app.ts:1519`). Update the shortcuts help panel and tooltips: "Ask Kame (KAH-meh) · tap to chat, hold to talk (K)".
7. **Phones:** block the long-press context menu, text selection and iOS callout on the Kame button (`contextmenu` preventDefault, `user-select: none`, `-webkit-touch-callout: none`, `touch-action: manipulation`), as the current mic button already does.
8. **Accessibility:** a screen-reader user can't discover hold. Keep the chat's mic button (item 5) as the accessible voice path; Kame's label: "Ask Kame, a Gemini-powered chat. Hold to talk." only when voice is on.
9. **Kame art polish: Kame grows up during a dive (D7, D8).** Kame's icon has four life stages, picked by how far the dive's story has got (share of chapters reached, so short and long episodes both reach Elder): Hatchling (first quarter: dark shell, big head and eyes), Juvenile (brown-green shell), Adult (today's Kame plus one barnacle), Elder sage (last quarter: white brows, cheek wrinkles, bright moss patch, two or three barnacles, trailing algae). Every dive starts at Hatchling. At 48px keep it simple (head size, shell colour, at most one barnacle plus the moss patch). Use the full detail only in the big Meet Kame avatar. When a new chapter's story beat lands in Kame, he does one quick dorsal-to-ventral flip (about 0.8 s, showing a pale belly) and comes back up as the new stage if the stage changed. This replaces a periodic timer flip, so motion is tied to story events. Skip the flip under `prefers-reduced-motion` (just swap the stage). The Meet Kame card adds one line: "Kame lives a whole lifetime in one dive. Real green turtles take about 30 years just to grow up." Sketch: `kame-life-stages.png`; aged detail: `kame-aged-variants-v2.png`.
10. **Creature card speaks Kame too (D9).** Today the creature fact card's ask bar (`index.html:742-759`) shows "Ask Gemini" with Gemini's own 4-point star, the placeholder "Ask about this creature...", and an "Ask" button, and the chat it opens is labelled "GEMINI MARINE GUIDE" (`controllers.ts:~1516`, `geminiEyebrowText`). story-panel-gemini left this door unchanged (its item 10), so after it lands this is the only place still branded with Gemini's star. Change: (a) the badge becomes a small Kame icon (current life stage, item 9) plus "Ask Kame", with hover and screen-reader text "Ask Kame, a Gemini-powered chat"; (b) placeholder "Ask Kame about the <creature name>..."; (c) the "Ask" button becomes the shared mic/send button (D6): empty box = hold to talk (only when voice is on, otherwise a plain send arrow, disabled until there is text); (d) the drawer's eyebrow, header and footer are NOT in this spec: they belong to `plans/fixes/meet-kame` (see R9). Checked on eb7ebd0: the drawer still says "GEMINI MARINE GUIDE" (`controllers.ts:1516`, `index.html:799`) and "YOUR STORY WITH GEMINI" (`controllers.ts:1581`); (e) the Gemini words this spec's own surfaces still show are renamed to Kame: G shortcut row (`index.html:261`, becomes the K row), starter-chip aria-label (`controllers.ts:1441`), dive intro text (`controllers.ts:1535`), Story Log placeholder "Ask Gemini about this story..." (`controllers.ts:1617`, becomes "Ask Kame about this story..."), fact card badge (`index.html:745`). Unchanged: "3 quick ideas →", the card's facts, and the ask bar hiding when Gemini is unavailable.

### Decisions
- D1 (Vijay, 2026-12-12) Mic badge on Kame only when voice is turned on.
- D2 (Vijay, 2026-12-12) One-time hint text near the icon for 3 seconds, then it disappears (placed above the icon on phones).
- D3 (Vijay, 2026-12-12) Instant fill-ring feedback while holding.
- D4 (Vijay, 2026-12-12) Single key K for Kame (tap K = chat, hold K = talk); retire both G and V ("On Keys : in agreement").
- D5 (Vijay, 2026-12-12) Hold-to-talk mic inside the chat too.
- D6 (Vijay, 2026-12-12) The chat's mic and send share one button (WhatsApp pattern): empty text box shows the hold-to-talk mic; as soon as there is text it becomes the send arrow (tap or Enter sends); clearing the text brings the mic back. When voice is off it is always the send arrow, disabled while the box is empty.
- D7 (Vijay, 2026-12-12) Kame ages from hatchling to elder sage within each dive, as a fun narrative (not strict biology), with wrinkles, barnacles and algae on the elder without losing cuteness.
- D8 (Vijay, 2026-12-12) Kame flips dorsal to ventral for fun. Proposed by Claude, not yet confirmed: flip on beat arrival instead of a periodic timer.
- D9 (Vijay, 2026-12-12) The creature fact card's Gemini entry gets the Kame look (icon, wording, shared mic/send button, Kame eyebrow and footer in the chat), so all three doors (Kame icon, Story Log, creature card) look the same.

## 2R. Pre-build review (Claude, 2026-12-12, against `20261212` eb7ebd0)
Adversarial read of this spec against the merged code. Each finding is resolved in the spec as written below; anything marked **(needs Vijay)** is a proposal.

- **R1 Locked voice loses its discovery path.** Today a child or parent tapping the locked mic sees "Adult setup" and a toast that explains voice exists (`voiceDock.ts` `showLockedToast`, `micSubLabel`). With the mic gone and "hold = tap" when locked, nothing in the dock tells a family that voice exists. Resolution: Settings keeps the Ask Out Loud card as the discovery path, and the first-time hint (D2) is shown only after voice is unlocked. **(needs Vijay)** Alternative: a one-line "Voice questions: ask a grown-up to turn on in Settings" in the empty chat when locked.
- **R2 Per-chapter question budget has no home.** The mic shows a budget arc, "n/limit" and an exhausted state (`syncVisibility`, `computeVoiceBudgetRing`). A budget arc on Kame would clash with the hold fill ring (D3). Resolution: no arc on Kame. When the chapter's voice budget is used up, the mic badge turns grey with a slash; a hold then shows the existing toast "All voice questions used for this episode, try typing instead" and opens nothing. The chat mic button shows the same state and a "n/limit" tooltip.
- **R3 Unavailable voice** (offline, mic permission denied, Gemini off): mic badge hidden, hold behaves like tap (D1). Mic-denied shows its existing notice once.
- **R4 A tap must not open a Gemini Live session.** Today `beginHold()` runs on `pointerdown`. Here it runs only when the 300 ms threshold is crossed, so taps never connect, never ask for the mic, and never count against the budget. Accept up to ~300 ms extra start delay; the fill ring covers it.
- **R5 First-ever mic permission prompt.** The browser prompt steals the pointer (`pointercancel`), so the first hold would end empty. Resolution: if permission is not yet granted, the first hold asks for it and shows "Mic ready, hold Kame again to ask". It doesn't count against the budget.
- **R6 Press during thinking or answering** stops the answer, as the mic does today (`pointerdown` while `answering`/`thinking` calls `cancelActiveTurn`), and does not open the chat.
- **R7 Voice from inside the chat.** The drawer already pauses the dive; `onResumeStory` resumes narration only when not paused (`app.ts:~458`), so a voice turn from the chat won't restart the story. Verified safe. Gap: spoken Q&A today only goes to the Story Log (`onRecordQa` to `appendVoiceQaToStoryLog`). Resolution: when the turn started from the chat, the question and answer transcript also appear as messages in the open chat.
- **R8 Creature card mic needs creature context.** The Live session today gets the dive/chapter context, not the creature. Resolution: a voice turn started from the fact card passes the card's creature data (name, depth label, description) into the Live session setup, the same data the typed ask uses. Test that a creature voice turn names the creature.
- **R9 Overlap with `meet-kame`.** That fix owns the drawer header/eyebrow ("Kame, the sea sage"), the Meet Kame card, the say-my-name clip, the Gemini footer and the Settings legal line. This spec therefore does not touch the drawer header or footer (item 10d), and the Meet Kame line in item 9 ("Kame lives a whole lifetime in one dive...") goes into `meet-kame`'s Appendix K and its text-review gate. Either can be built first; both edit `controllers.ts`, so the second rebases.
- **R10 Keyboard K.** Tap vs hold is measured from `keydown` to `keyup`; `e.repeat` is ignored; K is ignored with Ctrl/Cmd/Alt and while focus is in an INPUT, TEXTAREA or SELECT (as G is today, `app.ts:1604`), so typing "k" in the chat still types. Esc cancels a voice turn as today. Remove the V handlers (`voiceDock.ts:321-360`) and the G branch (`app.ts:1640`).
- **R11 Animation clashes on a 48px icon.** No flip, arrival pulse or stage swap while Kame is pressed, holding, listening, thinking or answering; queue them until idle. Count badge (top-right), mic badge (bottom-left) and fill ring never overlap at 48px (check in 2a at 390×844).
- **R12 Life stage source.** Stage = chapters reached ÷ total chapters for episodes. For dives without a chapter list, use story beats received (1 = Hatchling, 2 = Juvenile, 3 = Adult, 4+ = Elder). Reset on new dive, home, or chapter jump backwards (stage follows the current chapter, not the furthest).
- **R13 Screensaver.** Kame's gestures and K are inactive in Screensaver, as the mic is today (`syncVisibility`).
- **R14 Tests to add:** tap vs hold timing (299/301 ms), K tap/hold and typing guard, locked/exhausted/offline badge states, no Live connect on tap, first-permission hold, chat-started voice turn shows transcript in chat and doesn't unpause, creature voice context, life-stage mapping incl. backward jump, reduced-motion skips flip, a11y labels.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** hint-shown flag only set after the hint actually displays; voice settings untouched.
- [ ] **Idempotency & Re-Entry:** holding while a voice answer is playing stops it (same as tapping the speaker today); tap during listening is ignored; K held while the chat is open starts voice in the chat.
- [ ] **History & Focus Hygiene:** no new history entries; focus stays on Kame after a voice question.

### Track B
N/A — no canvas changes (Kame stages are DOM/SVG icon swaps).

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live check (`1280×800`, `390×844`, `412×915`): tap opens chat; hold starts voice; no badge/hold when voice off; hint once; no long-press menu on Android/iOS; K tap/hold; G and V gone from help | | | |
| `/check-code <base-branch> plans/features/kame-hold-to-talk` | | | |
| `/check-ui plans/features/kame-hold-to-talk <base-branch> <url>` | | | |
