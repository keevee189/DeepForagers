# Product Feature: Ask Out Loud — push-to-talk voice questions (`ask-out-loud`)

> First entry in `plans/product-features/`. Folder layout and `FEATURE_TEMPLATE.md` are still being agreed (thread "Brighten the Story Log look", Dec 11); this doc follows the fix template's gates until then. Source idea: `plans/FUTURE_EPISODES/ideas.md` Idea 16.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Feature Spec | Exploring | 2026-12-11 | Vijay: "lets record this as a new product feature" |
| Transcript spike | Pending | | Must pass before spec approval (see §5) |
| Implemented | Pending | | |
| Archived | Pending | | |

## 1. User Value & UX
Young viewers can't type, so today's Gemini chat is out of reach for the app's core audience. A big mic in the Story Dock lets a kid ask a question by voice at the moment curiosity strikes ("Why does the narwhal have a tusk?"), and hear the answer in the narrator's voice.

**Flow** ([`mockup-voice-dock.png`](mockup-voice-dock.png)):
1. **Listening to the story:** yellow mic on the left of the Story Dock, "Hold to ask a question". Story text on the light story-paper look (matches `plans/product-features/shipped/story-log-one-story`). Gold Story Archive box stays (episode-platform-and-ux-spec §1.4).
2. **Holding the mic:** narration pauses at once; mic turns coral and pulses; live waveform from the browser's own mic level (no API needed). **No spoken text on this screen** (Vijay, Dec 11): input transcription timing isn't guaranteed. "⏸ Story paused" badge; "Type instead" link.
3. **Gemini answering:** mic becomes a speaker; "You asked: …" appears once the input transcript arrives; answer captions fill in as output-transcript chunks arrive (full text at the end if they lag). The story resumes **after the spoken answer ends**, not on release.

## 2. Gate 0 — Terms & Consent
- Gemini API Additional Terms: users must be 18+, and the API may not be used in an app "directed towards or is likely to be accessed by individuals under the age of 18" (https://ai.google.dev/terms). Google declines legal guidance on adult gates (https://discuss.ai.google.dev/t/age-requirements-clarification-adults-only-gate-around-a-gemini-powered-feature-on-a-mixed-age-platform/210656).
- **Decided (Vijay, Dec 11):** an adult in the family must explicitly turn the mic on (Settings, behind an adult check). The mic is hidden until then.
- **Open:** is the Atlas home/family-only or public? If public for kids, check a provider/plan whose terms allow children before building.

## 3. Product-Fit Decisions (Dec 11)
- Accuracy: same gap as the existing text chat, not a new one. Every voice Q&A is written into the Story Log so nothing said is lost. Grounding answers in the episode's Science Claims Table is a nice-to-have for chat and voice alike.
- Voice: answers use the narrator's Gemini voice (verify in the spike that the Live voice sounds the same).
- Pacing is the user's choice; expected use is at home (desk/couch). Only hide the mic in Screensaver mode.
- Same context as the Gemini chat (story log, chapter, scene); answers short (~15–20 s), kid-friendly, ocean-topic.

## 4. Technical Notes
- Gemini Live API with automatic voice activity detection **disabled**; send activity start/end on press/release (documented for push-to-talk).
- Enable input and output audio transcription; interim input text is documented as emitted while speaking, final text at turn end; a server event can carry audio and transcript parts together (https://ai.google.dev/gemini-api/docs/live-api/live-transcribe, https://ai.google.dev/gemini-api/docs/live-guide).
- API key stays on the server; the browser gets short-lived tokens.
- Mic greys out with "Type instead" when offline or mic permission is denied.
- **Cheaper alternative:** push-to-talk → speech-to-text → existing text chat → text-to-speech (cheaper, more controllable, ~1 s slower).

## 5. Spike Before Spec Approval
Small push-to-talk test with a child's voice: how fast input and output transcripts arrive, transcript quality, end-to-end latency, and whether the Live voice matches the narrator. Outcome decides Live API vs the cheaper path.

## 6. Open Questions
1. Home-only or public (Gate 0)?
2. Live API or cheaper speech-to-text + text-to-speech path (after spike)?
3. Soft limit on questions per chapter?
