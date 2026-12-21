# Product Feature: Google sign-in for the family account (`google-sign-in`)

> Follows `plans/fixes/FIX_TEMPLATE.md` gates. Source: thread "Brainstorm Google and Apple sign-in" (Dec 11). **Phase 1 of 2** (decided Dec 11): this spec = Google sign-in, the family account and sessions. Phase 2 (`chat-history`, separate spec) = nickname profiles and per-episode saved chats, on the schema fixed here in §4.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Feature Spec | Exploring | 2026-12-11 | Vijay: "I will follow your recommendation." |
| 2a — Build & Polish | Pending | | |
| 2b — Checkpoint & Review | Pending | | Commit (`feat(google-sign-in): implemented`): |
| Archived | Pending | | |
| Branch move | Exploring | 2026-12-12 | Moved from 20261211-feature-specs onto 20261212-google-sign-in (off main); entry-point names refreshed for Kame (story-panel-gemini, kame-hold-to-talk). No decision changes. |
| Refresh | Exploring | 2026-12-21 | Copied onto `20261221-google-sign-in-spec` (off `20261221`). Four open questions answered (Vijay: "Accept all four"); updated for `local-chat-history` and the split UI/CSS files. |
| Parked | Exploring | 2026-12-21 | Not approved; no build. Vijay: "lets keep this feature as in \"exploration\" but lets merge it back into our daily… we can come back to it after our immediate tasks are done". On resume: re-check §5 against the code of the day and Render prices, then ask for *"Spec approved"*. |

- **Track:** `Track A — UI / Routing / State`
- **Governing standards:** [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md)

## Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-11 | Google sign-in + one-time self-declared 18+ attestation replaces the math gate. | People API birthday; Digital Credentials API now. | Google gives no age flag; birthday is self-entered; real ID check deferred until the app goes public. |
| 2026-12-11 | Storage: Render + SQLite on a Render persistent disk. | Stateless signed cookie only; Postgres. | Vijay: "Lets assume that we are going the Render/SQLite route." |
| 2026-12-11 | The app stays fully usable signed out. Sign-in only unlocks features that need to know who the user is (Gemini Live voice, persistent chats, and later ones). | Login wall / dedicated login page. | Vijay: "the app should be functional even for a non logged on user." Kids never meet a sign-in screen. |
| 2026-12-11 | Sign-in appears only in grown-up contexts: the Settings "Grown-up setup" card and a small sheet opened from a locked feature. Google One Tap auto-prompt stays off. | Full-page login; One Tap auto-prompt. | Vijay: "I love your thoughts on login." An auto-prompt would pop "Continue as …" over the story for a child to tap. |
| 2026-12-11 | Every Gemini feature needs sign-in, typed chat included (not just voice). | Leave typed chat open to signed-out users. | Gemini API terms require 18+ for all use; an open text box would let a child use Gemini with nobody signed in. Vijay: "Wow...yes indeed" / "yes for gemini chat". |
| 2026-12-11 | One login = one **family**. The person who signs in is assumed to be the adult. Family members are **conversants** (profiles) under that family; a primary conversant is created for the signed-in adult. | Separate logins per person; child accounts. | Vijay's data model (points 2–6). Only the grown-up has a Google identity. |
| 2026-12-11 | Store the minimum: Google `sub` (key), email, first name. Nothing else from Google, no tokens, no photo, no birthday. **No passwords, ever** (Google now, Apple later). | Email as the key; storing ID / access tokens. | Vijay: "yes store the sub", "not storing anything else from google", "we will store no passwords for none." Emails can change; `sub` is permanent. |
| 2026-12-11 | Conversants are identified by **nickname only**; the form field is labelled "Nickname". No first/last name, age or birthday. | Real names. | Vijay: "conversant is definitely using his nickname… No first name or last name." Limits what a leak exposes about children. |
| 2026-12-11 | No grown-up check inside a family: anyone in the family can view any conversant's chats and delete history or the account. Choosing a profile is an honor system. | Grown-up PIN; re-sign-in with Google; math question. | Vijay: kids on a parent's device already have everything needed to pass as the parent; "Anybody in the family can delete the account history keeps it easy from our side." Deliberate, not an oversight. |
| 2026-12-11 | Deleting the account shows a warning listing exactly what will be deleted (every conversant by nickname, their chats) and asks "Do you really want to do this?". On yes, everything for the family is deleted. | Type-DELETE confirmation; no confirmation. | Vijay: "we can just warn… that might be a small resistance… if they say yes, then we delete everything from the family group." |
| 2026-12-11 | Two phases: phase 1 = sign-in, families, sessions, primary conversant, delete account. Phase 2 = add nickname profiles, profile picker, save/reload chats per episode. Schema for both fixed now (§4). | One big build. | Vijay: "i am with you. two phases". Smaller first build, own review per phase, no migration later. |
| 2026-12-11 | **Any Google account** may sign in and create a family; no email allowlist. Cost guard instead: a per-family daily Gemini request cap alongside the IP rate limit (recommended). | Family email allowlist in server env. | Vijay, decision card: "Any Google account". Nothing to maintain. Trade-off accepted: anyone who finds the public URL can sign in, tick 18+ and use Gemini on Vijay's bill; a Family Link child could create a family. |
| 2026-12-21 | Remove the `7 × 8 = ?` math gate and its 18+ checkbox entirely. | Keep it next to sign-in. | Vijay: "Accept all four". Signed out means no Gemini, so sign-in replaces it. |
| 2026-12-21 | Sessions last 30 days, sliding (renewed with use). | Shorter or fixed expiry. | Vijay: "Accept all four". |
| 2026-12-21 | The primary conversant's nickname defaults to the Google first name, editable. | Ask for a nickname at attestation. | Vijay: "Accept all four". |
| 2026-12-21 | Daily Gemini cap: 200 requests per family (`FAMILY_DAILY_GEMINI_CAP`). | No cap; email allowlist. | Vijay: "Accept all four". Cost guard for open sign-in. |
| 2026-12-21 | Deleting the family account also clears the Kame chats saved in this browser (`ChatHistoryStore.clearAll()`), and the warning says chats saved on other devices stay there until cleared on those devices. | Leave local chats alone. | `local-chat-history` shipped Dec 16. Without this, "Delete everything" would be untrue. Proposed Dec 21, agreed with "Accept all four". |
| 2026-12-21 | `messages` gains a `turn_id` column. | Pair questions and answers by time. | Matches the browser store's record shape, so phase 2 can upload saved chats with pairs intact. |
| 2026-12-21 | Signing in turns voice on when the browser has no saved voice choice. A saved "off" stays off. The switch stays in Settings as a plain on/off. | Voice off until switched on by hand. | Vijay: "Accept both". |
| 2026-12-21 | Test-only sign-in for automated checks: off by default, `AUTH_TEST_MODE=1`, localhost only, and the server refuses to start if it is set on Render. Vijay checks real Google sign-in. | No test sign-in (everything behind sign-in goes unchecked by agents). | Vijay: "Accept both". It bypasses Google, so it has its own tests. |

## 1. User Value & Problem
- **Today:** voice Gemini is unlocked by a `7 × 8 = ?` math question plus an 18+ checkbox, saved only in `localStorage` (`ts/voiceDock.ts` `PARENTAL_CHALLENGE` / `isParentalGateValid`, `#settings-voice-gate` in `index.html`). Any child who knows times tables passes it, it resets per browser, and it covers voice only: `POST /api/chat` (typed chat) and `POST /api/live-token` only have IP rate limits (`ts/server.ts`, `SlidingWindowRateLimiter(20, 60_000)`), no identity.
- **Gemini API terms** require users to be 18+ (https://ai.google.dev/terms). The app is home / family only (Ask Out Loud Gate 0).
- **Goal:** a grown-up signs in once with Google and confirms "I'm 18+ and setting this up for my family". That unlocks all Gemini features for the household on that device, and creates a family account that phase 2 hangs nickname profiles and saved chats on.
- **Already shipped (Dec 16, `local-chat-history`):** Kame chats, typed and voice, are saved per experience in this browser's IndexedDB (`ts/chatHistoryStore.ts`). They belong to the browser, not to a family. Phase 1 leaves that store as it is, apart from clearing it on account deletion.

### What Google does and doesn't tell us (researched Dec 11)
- Sign in with Google returns name, email and a stable `sub` ID. **No age or adult flag.** Teens 13 to 17 have normal accounts, and Family Link kids can use Sign in with Google if a parent allows it.
- The People API birthday is self-entered, needs a sensitive scope and Google app verification. Not proof.
- Real proof on the web is Chrome's Digital Credentials API (`age_equal_or_over 18` from a Google/Apple Wallet ID). Deferred until the app goes public (§8).

## 2. UX Flow (phase 1)
1. **Signed out:** the whole app works: stories, Atlas, X-Ray, narration, Story Log. Settings shows a "Grown-up setup" card with the official Google button ("Sign in with Google"). All Gemini use is gated behind sign-in: typed Kame chat and Kame hold-to-talk voice. (Kame chat Read aloud uses the browser's own voice and makes no Gemini call.) Tapping any Gemini entry point (the Kame dock icon, by tap or hold, or the `K` key; sending in the Kame chat; the creature fact card's Ask Kame bar `#btn-fact-kame`; Ask Kame from the Passport quiz, `ts/ui/passportWiring.ts`) opens a small sheet: `"Ask a grown-up (18+) to sign in."` with the Google button; the story pauses and keeps its place. No Gemini call is made. Google One Tap auto-prompt is off. Chats already saved in this browser stay readable while signed out, with trash and Start over still working (same rule as `local-chat-history` Q2 for a locked Gemini).
2. **Sign-in:** Google Identity Services (GIS) button → popup / FedCM prompt. No redirect, so the story keeps its place.
3. **First sign-in only (new family):** a short dialog: `"I'm 18 or older and I'm setting up Living Ocean Atlas for my family."` [I agree] [Cancel]. Cancel signs out and creates nothing. Agree creates the family and its primary conversant (nickname defaults to the Google first name, editable). Later sign-ins on any device skip this dialog, because the attestation is stored with the family.
4. **Signed in:** Settings card shows the initial, first name, "Grown-up mode on", [Sign out] and [Delete family account]. Gemini entry points unlock. The voice switch becomes a plain on/off: sign-in turns it on if this browser has no saved choice (no `enabled` key), and a saved `false` stays off, so `loadVoiceQaSettings()` must tell the two apart. Voice limit and language settings stay where they are.
5. **Delete family account:** a warning dialog lists what will be deleted: the family account, every conversant by nickname, and all their saved chats (phase 1: only the primary conversant, plus the Kame chats saved in this browser). Small print: `"Chats saved on other devices stay there until you clear them on that device."` `"Do you really want to do this?"` [Delete everything] [Cancel]. On delete: all rows for the family are removed, then this browser's chat store is cleared, the session ends, entry points re-lock. If the server delete fails, nothing local is cleared and the dialog says so. Any family member can do this (Decision Log).
6. **Session expiry / sign out:** entry points re-lock; chats saved in this browser are kept; an in-flight answer finishes, the next request opens the sign-in sheet.
7. **Offline / Google script blocked:** card says "Sign-in needs an internet connection"; the story itself is unaffected.
8. **Daily Gemini cap reached** (per family): Gemini entry points show `"That's all the ocean questions for today — come back tomorrow!"`; the story is unaffected.

## 3. Architecture
- **Client (`ts/auth.ts` new; Settings UI in `index.html` / `ts/ui/controllers/overlays.ts`; `styles/02-top-bar-popovers.css`):** load `https://accounts.google.com/gsi/client`, render the button, send the returned ID token (`credential`) to the server once. Never store the ID token anywhere. The client learns sign-in state only from `GET /api/auth/me`.
- **Server (`ts/server.ts`, new `ts/authSession.ts`, new `ts/db.ts`):**
  - `POST /api/auth/google` `{ credential }` → verify against Google's public keys (signature, `iss` ∈ {`accounts.google.com`, `https://accounts.google.com`}, `aud` = our client ID, `exp`, `email_verified`). Library: `google-auth-library` (official) or `jose`; pick at build. Look up the family by `google_sub`; if found, start a session; if not, reply `{ needsAttestation: true }` and hold the verified identity for a short time (≤ 10 min, in memory, keyed by a one-time nonce) until attestation.
  - `POST /api/auth/attest` `{ nonce }` → creates the family + primary conversant in one transaction, records `adult_attested_at` and `attestation_version`, starts a session.
  - `GET /api/auth/me` → `{ signedIn, firstName, primaryConversant: { id, nickname } }`.
  - `POST /api/auth/logout` → revokes the session row, clears the cookie.
  - `DELETE /api/family` → deletes the family; cascades remove conversants, messages and sessions (§4).
  - **Session cookie** `df_session`: a random 32-byte ID; `HttpOnly; Secure (except localhost); SameSite=Lax; Path=/`; 30-day sliding expiry. The DB stores only its SHA-256 hash, so a copied DB file can't be used to sign in.
  - **Test sign-in (`AUTH_TEST_MODE=1`, off by default):** `POST /api/auth/test-login` `{ sub, email, firstName }` stands in for a verified Google identity, then follows the same attestation and session path. The route exists only when the mode is on (otherwise `404`). It accepts only direct loopback connections with a `localhost` / `127.0.0.1` / `[::1]` `Host`, and ignores forwarded headers. The server exits at startup with a clear error if the mode is on and it is running on Render (Render's own environment variable; confirm its name at build) or `NODE_ENV=production`.
  - **CSRF:** state-changing auth routes require `Content-Type: application/json` and an `Origin` matching the app's own origin.
  - **Enforcement:** `/api/chat` and `/api/live-token` return `401 { error: 'sign_in_required' }` without a valid session. Cost guard (any Google account can sign in): a per-family daily cap on Gemini requests (chat turns + live-token mints; 200/day, set in env `FAMILY_DAILY_GEMINI_CAP`) alongside the existing IP limit; over the cap → `429 { error: 'daily_cap_reached' }`. Counter kept in memory per family per UTC day (resets on restart; acceptable). One live-token mint counts as 1 even though its token is valid for up to 30 minutes of voice, so the cap bounds the number of voice sessions, not their length.
- **SQLite (`node:sqlite`, built into Node; no extra dependency):**
  - File path from `DB_PATH` (local default `data/deepforagers-<port>.db` so each agent's server has its own file; `data/` gitignored). On Render: a persistent disk mounted at e.g. `/var/data`.
  - `PRAGMA foreign_keys = ON` on **every** connection (off by default in SQLite; without it the cascades silently don't run). `PRAGMA journal_mode = WAL`.
  - Migrations: numbered SQL in `ts/db.ts`, tracked in a `schema_version` table, applied at startup.
  - Expired sessions are purged at startup and once a day.
- **Render cost & ops (verify current prices before switching):** a persistent disk needs a paid instance (~$7/mo) plus disk storage (~$0.25/GB/mo). With a disk attached: one instance only, and a few seconds of downtime per deploy (no zero-downtime deploys). Render snapshots disks daily; add a nightly copy of the DB file as our own backup.
- **Config:** Google Cloud OAuth client (Web). Authorized JavaScript origins: `http://localhost:8123`, `:8124`, `:8125`, `:8129`, and `https://deepforagers.onrender.com`. Env: `GOOGLE_CLIENT_ID` (exposed via a small `GET /api/auth/config`), `DB_PATH`, `FAMILY_DAILY_GEMINI_CAP`, `AUTH_TEST_MODE` (local checks only; never set on Render).
- **PWA:** `ts/pwa.ts` already skips `/api/*`; confirm `ts/sw.ts` never caches `/api/auth/*` or `/api/family`.
- **Privacy & logs:** server logs never print email, `sub`, cookie or token. Deleted data can remain in Render disk snapshots / our backups until they roll over; say so in the delete warning's small print and in `README.md`.

## 4. Data Model (fixed for both phases)
Phase 1 creates all four tables but only writes `families`, `sessions` and the primary row in `conversants`. Phase 2 writes more `conversants` rows and `messages`.

| Table | Columns | Notes |
| :--- | :--- | :--- |
| `families` | `id` (PK), `google_sub` (UNIQUE, NOT NULL), `email`, `first_name`, `adult_attested_at`, `attestation_version`, `created_at`, `last_login_at` | The signed-in adult. `email` kept for display only. Apple later adds an `apple_sub` column. |
| `conversants` | `id` (PK), `family_id` → `families.id` ON DELETE CASCADE, `nickname` (NOT NULL), `is_primary` (0/1), `created_at` | UNIQUE (`family_id`, `nickname`). Exactly one `is_primary = 1` per family, created at attestation. |
| `messages` | `id` (PK), `conversant_id` → `conversants.id` ON DELETE CASCADE, `turn_id`, `experience_key` (e.g. `episode:whale_fall`), `role` (`user` \| `gemini`), `mode` (`text` \| `voice`), `content`, `created_at` | Phase 2 only. `experience_key` makes per-episode history possible; `role` tells questions from answers; `mode` puts typed and spoken turns on one timeline; `turn_id` keeps a question with its answer. Same shape as the browser store, whose extra `subject_name` is kept or dropped in phase 2. |
| `sessions` | `id_hash` (PK), `family_id` → `families.id` ON DELETE CASCADE, `created_at`, `expires_at`, `last_seen_at`, `revoked_at` | Maps a session to the family (primary account). Cookie holds the raw ID; DB holds only the hash. |

- **Deliberately not stored:** Google ID / access / refresh tokens (we call no Google APIs; GIS gives no refresh token), profile photo, birthday, any real name or age of a conversant, IP addresses.
- **Security invariant for phase 2 (write the test now):** any request naming a `conversant_id` must check that conversant belongs to the session's family; otherwise reply `404`. Prevents reading another family's chats by changing a number.

## 5. Files Touched (estimate, checked against `20261221`)
- **New:** `ts/auth.ts`, `ts/authSession.ts`, `ts/db.ts`, `tests/auth.test.ts`, `tests/db.test.ts` (cascades, FK pragma, session hash). `tests/auth.test.ts` also covers test sign-in: `404` when off, refused for a non-loopback client or `Host`, startup refused on Render.
- **Server:** `ts/server.ts` (auth routes; session check and cap in `handleChat` and `handleLiveToken`; the Google verifier injected through `AppServerOptions`, like `createLiveToken`).
- **Client:** `ts/voiceDock.ts` (remove math gate, add sign-in check), `ts/chatClient.ts` and `ts/liveVoiceClient.ts` (401 → sign-in sheet; cap message), `ts/ui/controllers/overlays.ts`, `ts/ui/controllers/domRefs.ts`, `ts/ui/chatHistoryUi.ts` (clear on account deletion), `ts/ui/passportWiring.ts`, `ts/app.ts`, `ts/app/bindings.ts`, `ts/app/keyboard.ts`, `index.html`, `styles/02-top-bar-popovers.css`, `styles/08-voice-landscape.css`.
- **Copy:** `ts/quickTour.ts` slide 5 says "Enable voice chat in Settings"; it must mention grown-up sign-in.
- **Config & docs:** `.env.example`, `.gitignore` (`data/`), `API.md`, `README.md`, `REQUIREMENTS.md` (drops the `7 × 8` unlock).
- **Existing tests:** `tests/ask-out-loud-budget.test.ts` (math gate removal), `tests/ask-out-loud-api.test.ts` and `tests/chat.test.ts` (requests now need a session).

### Overlap with other active specs
- **`parental-gate-popover-overlap` (Exploring):** fixes the layout of the math-gate section this spec deletes. Its popover height limit is still useful for the "Grown-up setup" card. If it ships first, re-check it with the new card; if this ships first, retarget it.
- **`kame-challenges` (Approved):** challenge 3 ("Ask Kame 1 question") swaps to a local action when `!isGeminiEnabled()`. It must also swap when signed out, or a child can't reach 3/3. Whichever ships second adds that check.

## 6. Edge Cases
- Same Google account signs in on a second device → same family, no attestation dialog, second session row.
- Attestation abandoned (tab closed) → nothing stored; the held identity expires.
- Delete account while offline or on a server error → nothing is deleted on either side; the dialog offers a retry.
- Two families sharing one browser → both see that browser's saved chats until phase 2 ties chats to profiles. Accepted for phase 1.
- Delete account on device A while device B is signed in → B's session is gone (cascade); B's next request opens the sign-in sheet.
- Google account email changes → family still found by `sub`; `email` updated on next sign-in.
- Two adults (e.g. both parents) sign in with different Google accounts → two separate families in phase 1. Joining one family is out of scope (§8).

## 7. Open Questions for Vijay
1. ~~Family email allowlist?~~ **Decided (Dec 11):** none; any Google account may sign in.
2. ~~Remove the math gate entirely?~~ **Decided (Dec 21):** yes.
3. ~~Session length?~~ **Decided (Dec 21):** 30 days, sliding.
4. ~~Primary nickname default?~~ **Decided (Dec 21):** Google first name, editable.
5. **Open investigation (not blocking phase 1): a real adult signal at sign-in.** Track whether Google or Apple add an age / adult signal to sign-in, and how far Chrome's Digital Credentials API (`age_equal_or_over 18` from a Wallet ID) has spread across browsers and countries. Also watch Apple's Declared Age Range API and Google Play Age Signals API, which today work only inside native iOS / Android apps, not on the web. A credit card check (e.g. a payment-provider authorization confirming a credit card, not debit or prepaid, which teens often hold in their own name; a parent's card can also sit in a child's own account, e.g. a Google family payment method or Apple Family Sharing) is a weaker candidate: Ofcom lists credit card checks as a UK age-assurance method (https://www.ofcom.org.uk/online-safety/protecting-children/age-assurance), but it needs a payment provider and a card form, which is heavy for a free family app; reconsider only if the app goes public or adds a paid tier. When one is dependable, restrict primary accounts to verified adults (§8). Vijay (Dec 11): "we should keep that an open issue and investigate further."
6. ~~Voice switch after sign-in?~~ **Decided (Dec 21):** on at sign-in unless a saved "off" exists.
7. ~~Test sign-in for automated checks?~~ **Decided (Dec 21):** yes, localhost only (§3).

## 8. Later Phases (separate specs)
- **Phase 2 — `chat-history`:** "Who's diving?" profile picker (honor system, per device in `localStorage`), add a nickname profile (any family member), per-conversant history delete with a warning, and sync chats to `messages`. Saving per episode, reloading and sending the last 10 turns to Gemini already work in the browser (`local-chat-history`), so this phase adds profiles, upload of existing browser chats (ask first, and ask which profile), and the same history on every device. The browser keeps 50 pairs per experience; decide whether the server does too. Decide message retention there (e.g. 90 days). Children's words are stored here, so this phase carries the privacy weight.
- **Phase 3 — Apple sign-in:** paid Apple Developer account, Services ID, `.p8` key, HTTPS callback; `apple_sub` column on `families`; Apple requires in-app account deletion (already built in phase 1).
- **Joining one family from two Google accounts:** not planned.
- **Verified adults as primary accounts:** once there is a dependable way to confirm a Google account holder is an adult (e.g. Digital Credentials API `age_equal_or_over 18`, or a future Google signal), require it before an account can become a family's primary account, replacing the self-declared 18+ promise. Vijay (Dec 11): "when we have a better process of identifying adults… then we can enforce which of the google account holders can be primary accounts."
- **If the app goes public:** real age check via Digital Credentials API; revisit COPPA (US law for commercial services collecting data from under-13s; a private, non-commercial family app is likely outside it, but with open sign-in this deserves a fresh look before phase 2 stores children's words; not legal advice). Adding an email allowlist later is a small change if strangers show up.

## 9. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** a missing or expired session never clears Ask Out Loud limit settings in `localStorage`.
- [ ] **Idempotency & Re-Entry:** signing in mid-dive keeps the chapter and elapsed progress; repeated sign-in clicks don't stack popups; a second `POST /api/auth/attest` with the same nonce creates nothing.
- [ ] **History & Focus Hygiene:** sign-in sheet, attestation and delete dialogs push no history entries, close on `Esc`, and return focus to the element that opened them.
- [ ] **Panel-Swap Consistency:** the sign-in sheet replaces the Kame drawer or voice panel at the same anchor on desktop and phone, and the "Grown-up setup" card stays inside `#settings-popover` without covering the Story Dock.

### Track B — Visual, Simulation & Standards Retrofit
N/A — no canvas or simulation changes.

## 10. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` (incl. FK cascade, session-hash, cross-family 404 tests) | | | |
| Live browser check (`1280×800` & `390×844`; signed-out app fully usable, sign-in sheet from Kame tap / Kame hold-to-talk / Kame chat / Ask Kame bar, first sign-in attest, second device skips attest, sign out, expired session, delete account warning + cascade + this browser's chats cleared, saved chats readable while signed out, `Esc`) | | | |
| Real Google sign-in on `:8123` and on Render (Vijay; agents can't use a Google account) | | | |
| Local checkpoint commit (`feat(google-sign-in): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/features/google-sign-in` | | | |
| `/check-ui plans/features/google-sign-in <base-branch> <url>` | | | |
