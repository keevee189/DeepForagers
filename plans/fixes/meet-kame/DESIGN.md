# Fix Spec: Meet Kame Card, Say-My-Name Clip & Gemini Attribution Footer (`meet-kame`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-12 | Split from `plans/features/shipped/story-panel-gemini` Phase 2 per Vijay ("yes and can we record 1 as a 'fix'"). Mockup: `plans/features/shipped/story-panel-gemini/mockup-meet-kame.png`. |
| 2a — Build & Polish | Pending | | |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(meet-kame): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State` *(plus static narration audio clip & factual claim verification for the Meet Kame card)*
- **Governing standards (if Track B):** N/A — DOM drawer header/footer, Settings legal line, and modal/card UI; no canvas changes.

## 1. Problem & Root Cause
`story-panel-gemini` Phase 1 and `kame-hold-to-talk` / `kame-experience-review-fixes` shipped the round **Kame** turtle icon, life-stage progression (`hatchling` → `juvenile` → `adult` → `elder`), `"ASK KAME"` / `"YOUR STORY WITH KAME"` drawer headers, the `"Powered by Google Gemini · Gemini can make mistakes"` chat footer, and Kame's system-prompt identity. Remaining unbuilt work from `story-panel-gemini` Phase 2 (D12–D14 & Appendix K): no `"Meet Kame"` introduction card inside the drawer, no `"🔊 KAH-meh"` pronunciation clip, and no Settings legal line (`"Gemini is a trademark of Google LLC"`).

## 2. Proposed Fix & Files Touched
1. **Drawer header & Meet Kame trigger (D12):** Add a small turtle button in the `"ASK KAME"` / `"YOUR STORY WITH KAME"` drawer header opening the **Meet Kame** card.
2. **"Meet Kame" card (D13, Appendix K):** Short card (4–5 kid-friendly lines) covering Urashima Taro, Chinese oracle-bone turtle shells, Kurma, Turtle Island, and real sea turtle navigation/biology science. Myths are labelled as stories and science as facts; all factual claims in Appendix K below must be verified against sources and pass the text-review gate before sign-off.
3. **Say-my-name clip (D14):** `"🔊 KAH-meh"` pill next to Kame's name playing a short pre-recorded static audio clip in the narrator's voice (`"Kah-meh. Hello, I'm Kame."`) with no runtime API call, respecting the app's mute setting.
4. **Settings legal line (D11):** `"Gemini is a trademark of Google LLC"` (exact text from Google's Legal line generator; the chat footer `"Powered by Google Gemini · Gemini can make mistakes"` is already shipped).

### Files
`index.html`, `styles.css`, `ts/app.ts`, `ts/ui/controllers.ts`, `audio/narration/` (static say-my-name WAV/MP3), `tests/chat.test.ts` / `tests/ui/smoke.ui.ts`.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** No new stored settings; `"🔊 KAH-meh"` clip respects the existing mute/audio toggle.
- [ ] **Idempotency & Re-Entry:** Opening/closing the `"Meet Kame"` card inside the drawer preserves the active chat messages and story log; re-clicking `"🔊 KAH-meh"` restarts cleanly without overlapping clips.
- [ ] **History & Focus Hygiene:** Opening `"Meet Kame"` does not push browser history; `Esc` closes the card first before closing the drawer and returns focus to the trigger button.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** N/A — no canvas or episode simulation changes.
- [ ] **Factual claims & telemetry:** Verify all 8 historical/scientific claims in Appendix K below with cited sources before 2a/sign-off.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | |
| Local checkpoint commit (`fix(meet-kame): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/meet-kame` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/meet-kame <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |

## Appendix K — "Meet Kame" card, draft copy (needs claim verification & text-review gate)
Mockup: [`../../features/shipped/story-panel-gemini/mockup-meet-kame.png`](../../features/shipped/story-panel-gemini/mockup-meet-kame.png)

Header: turtle avatar · **Kame** · 🔊 KAH-meh · *The sea sage*

> Hello, I'm Kame. My name means "turtle" in Japanese. I have been swimming through the ocean, and through people's stories, for a very long time. Ask me anything about the dive you're on, and I'll do my best to help.

**Turtles in old stories** (tag: STORIES)
- **Japan:** A kind fisherman named Urashima Taro saved a sea turtle. To thank him, the turtle carried him down to the Dragon Palace at the bottom of the sea.
- **China:** Over 3,000 years ago, people carved questions on turtle shells and looked for answers in the cracks. Some of the oldest Chinese writing is on those shells.
- **India:** In Hindu stories, Vishnu became a giant turtle named Kurma and held a mountain on his back while the great ocean was churned.
- **North America:** In many Indigenous stories, the land rests on a great turtle's back. That is why some people call North America "Turtle Island".

**Real turtle superpowers** (tag: SCIENCE)
- Sea turtles have swum Earth's oceans for over 100 million years, since the time of the dinosaurs.
- Green sea turtles cross thousands of kilometers of open ocean, partly by sensing Earth's magnetic field.
- Many green sea turtles come back to nest on the same beach where they hatched, decades later.
- Green sea turtles are named for their green fat, which comes from eating seagrass and algae.
- A resting sea turtle can hold its breath for hours.
- Kame lives a whole lifetime in one dive. Real green turtles take about 30 years just to grow up.

Card footer: "My answers come from Google Gemini, an AI. I can make mistakes, so if something sounds surprising, check it with a grown-up or a book."

Claims to verify in the text-review pass (sources to cite there): oldest sea turtle fossils (~120 million years, *Desmatochelys padillai*); green turtle magnetic navigation (Lohmann lab); natal homing and age at first nesting (~25–35 yr midpoint / ~20–50 yr range, NOAA Fisheries); origin of the name "green" turtle; resting breath-hold duration; Shang dynasty oracle bones (~1250 BCE, turtle plastrons); Kurma in the churning of the ocean (Samudra Manthan); Turtle Island in Haudenosaunee and Anishinaabe tradition.
