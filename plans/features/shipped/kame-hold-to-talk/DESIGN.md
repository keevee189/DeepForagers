# Feature Spec: Tap Kame to chat, hold Kame to talk (`kame-hold-to-talk`)

> Made from `plans/fixes/FIX_TEMPLATE.md` (features use it with mockups). Phase 3 of the Story Dock clean-up: builds on `plans/features/story-panel-gemini` (Phases 1-2, being built by Antigravity on `20261212-story-panel-gemini`). Do not modify production code until signed off ("Fix spec approved"), and not before story-panel-gemini has landed.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Spec | Approved | 2026-12-12 | Vijay: "fix spec approved" (D8 full flip cycle confirmed; Meet Kame card line moved to `plans/fixes/meet-kame/DESIGN.md`). |
| 2a — Build & Polish | Approved | 2026-12-12 | Vijay: "yes. I am good. Lets finish this work now. let 2b begin" |
| 2b — Checkpoint & Review | PASS | 2026-12-12 | Commit (`feat(kame-hold-to-talk): implemented`): `1747002`; fixes verified at `1e015a6` (`PASS` on `/check-code` and `/check-ui`). |
| Archived | Implemented | 2026-12-12 | Vijay: "lets do it :). push all the changes to origin too." |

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
2. **Mic badge & voice budget counter (D1, 2a polish).** When an adult has turned voice on (Ask Out Loud settings), Kame shows a small mic badge in the bottom-left corner at `0/4`; the chapter count stays top-right. Once the first voice question is asked (`1/4`..`3/4`), an orange `1/4`..`3/4` counter **replaces** the mic badge in that same bottom-left spot (avoiding a 3-badge crowd); at `4/4` (exhausted), the bottom-left counter turns red (`#ff5c5c`) so it's clear voice is done for this episode. When voice is off, locked, offline, or signed out, there is no badge or counter, and hold behaves like tap. No "locked" surprise from a hidden gesture.
3. **First-time hint (D2).** The first time Kame appears with voice on, a small bubble "Tap to chat · Hold to talk" shows **above** the icon (not below: on phones the icon sits at the screen's bottom edge) for 3 seconds, then fades, and dismisses immediately on click, hold, or `K` key. Shown once per device (`localStorage` + session guard).
4. **Instant press feedback (D3).** As soon as a finger or mouse is down, a cyan ring starts filling around Kame; at 300 ms it completes and the panel switches to "Kame is listening · story paused" with the waveform (with `"Full Chat →"` removed). If released early and voice is on, the chat opens normally; a tiny "Hold longer to talk" nudge appears only if the user does two short taps within a few seconds after the hint has been shown (tune in 2a).
5. **Mic inside the chat (D5).** The Kame chat gets a hold-to-talk mic button next to the text box, using the same voice flow; hidden when voice is off. The mic and send share one button (D6) and display the same shared additive `ChapterQuestionBudget` `1/4`..`4/4` counter badge when empty. During voice answers in chat, show the `You asked: …` line above a single-line frosted-white panning ticker.
6. **Keyboard: one key, K (D4).** Tap K = open/close chat, hold K = talk. K is unused today. Retire G (`app.ts:~1628`) and V (`voiceDock.ts:332,353`, `app.ts:1519`). Update the shortcuts help panel and tooltips: "Ask Kame (KAH-meh) · tap to chat, hold to talk (K)".
7. **Phones:** block the long-press context menu, text selection and iOS callout on the Kame button (`contextmenu` preventDefault, `user-select: none`, `-webkit-touch-callout: none`, `touch-action: manipulation`), as the current mic button already does.
8. **Accessibility:** a screen-reader user can't discover hold. Keep the chat's mic button (item 5) as the accessible voice path; Kame's label: "Ask Kame, a Gemini-powered chat. Hold to talk." only when voice is on.
9. **Kame art polish: Kame grows up during a dive (D7, D8).** Kame's icon has four life stages, picked by how far the dive's story has got (share of chapters reached, so short and long episodes both reach Elder): Hatchling (first quarter: dark shell, big head and eyes), Juvenile (brown-green shell), Adult (today's Kame plus one barnacle), Elder sage (last quarter: white brows, cheek wrinkles, bright moss patch, two or three barnacles, trailing algae). Every dive starts at Hatchling. At 48px keep it simple (head size, shell colour, at most one barnacle plus the moss patch). Use the full detail only in the big Meet Kame avatar (once `meet-kame` ships). When a new chapter's story beat lands in Kame, he does a full dorsal-to-ventral flip cycle: flip to ventral (showing a pale belly), hold 0.8 s, and flip back to dorsal in the new stage if the stage changed. This replaces a periodic timer flip, so motion is tied to story events. Skip the flip under `prefers-reduced-motion` (just swap the stage). (The Meet Kame card life-stage line was moved to `plans/fixes/meet-kame/DESIGN.md`.) Sketch: `kame-life-stages.png`; aged detail: `kame-aged-variants-v2.png`.
10. **Creature card speaks Kame too (D9).** Today the creature fact card's ask bar (`index.html:742-759`) shows "Ask Gemini" with Gemini's own 4-point star, the placeholder "Ask about this creature...", and an "Ask" button, and the chat it opens is labelled "GEMINI MARINE GUIDE" (`controllers.ts:~1516`, `geminiEyebrowText`). story-panel-gemini left this door unchanged (its item 10), so after it lands this is the only place still branded with Gemini's star. Change: (a) the badge becomes a small Kame icon (current life stage, item 9) plus "Ask Kame", with hover and screen-reader text "Ask Kame, a Gemini-powered chat"; (b) placeholder "Ask Kame about the <creature name>..."; (c) the "Ask" button becomes the shared mic/send button (D6): empty box = hold to talk (only when voice is on, otherwise a plain send arrow, disabled until there is text); (d) the chat opened from a creature keeps the creature's portrait and name as the subject, but its eyebrow reads "ASK KAME" instead of "GEMINI MARINE GUIDE" and it shows the same "Powered by Google Gemini · Gemini can make mistakes" footer as the Story Log. If story-panel-gemini Phase 2 already changed the eyebrow for every mode, (d) only needs verifying. Unchanged: "3 quick ideas →", the card's facts, and the ask bar hiding when Gemini is unavailable.

### Decisions
- D1 (Vijay, 2026-12-12) Mic badge on Kame only when voice is turned on.
- D2 (Vijay, 2026-12-12) One-time hint text near the icon for 3 seconds, then it disappears (placed above the icon on phones).
- D3 (Vijay, 2026-12-12) Instant fill-ring feedback while holding.
- D4 (Vijay, 2026-12-12) Single key K for Kame (tap K = chat, hold K = talk); retire both G and V ("On Keys : in agreement").
- D5 (Vijay, 2026-12-12) Hold-to-talk mic inside the chat too.
- D6 (Vijay, 2026-12-12) The chat's mic and send share one button (WhatsApp pattern): empty text box shows the hold-to-talk mic; as soon as there is text it becomes the send arrow (tap or Enter sends); clearing the text brings the mic back. When voice is off it is always the send arrow, disabled while the box is empty.
- D7 (Vijay, 2026-12-12) Kame ages from hatchling to elder sage within each dive, as a fun narrative (not strict biology), with wrinkles, barnacles and algae on the elder without losing cuteness.
- D8 (Vijay, 2026-12-12) Confirmed: on new beat arrival, Kame does a full flip cycle (flip dorsal → ventral, hold 0.8 s, flip back; skip under `prefers-reduced-motion`).
- D9 (Vijay, 2026-12-12) The creature fact card's Gemini entry gets the Kame look (icon, wording, shared mic/send button, Kame eyebrow and footer in the chat), so all three doors (Kame icon, Story Log, creature card) look the same.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** hint-shown flag only set after the hint actually displays; voice settings untouched.
- [x] **Idempotency & Re-Entry:** holding while a voice answer is playing stops it (same as tapping the speaker today); tap during listening is ignored; K held while the chat is open starts voice in the chat.
- [x] **History & Focus Hygiene:** no new history entries; focus stays on Kame after a voice question.

### Track B
N/A — no canvas changes (Kame stages are DOM/SVG icon swaps).

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (446/446) | 2026-12-12 | Includes `VoiceDockController` `K` tap/hold, shared mic/send, `0/4..4/4` budget, and life-stage tests (`1e015a6`) |
| Live check (`1280×800`, `390×844`, `412×915`): tap opens chat; hold starts voice; no badge/hold when voice off; hint once; no long-press menu on Android/iOS; K tap/hold; G and V gone from help | PASS | 2026-12-12 | Verified on `http://localhost:8124` (`1280×800` & `390×844`) across `?episode=sailfish_invisible_sword`, `?diver=whale`, `?episode=manta_ricochet`, `?episode=cuttlefish_hypnosis`, and `/` |
| `/check-code 20261212 plans/features/kame-hold-to-talk` | PASS | 2026-12-12 | Reviewed `1747002`, fixes verified at `1e015a6`; Must-Fix: 0; deferred: none |
| `/check-ui plans/features/kame-hold-to-talk 20261212 http://localhost:8124` | PASS | 2026-12-12 | Reviewed `1747002`, fixes verified at `1e015a6` (`deepforagers-shell-v120`); Must-Fix: 0; deferred: none (non-blocking notes: `[popover]` top-layer query visibility, tooltip overlap on `"Type instead"`, 3 s hint overlap on `"Ascent"`) |
