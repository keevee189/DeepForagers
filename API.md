# Living Ocean Atlas — Backend API

All backend endpoints are served by the unified Node.js server (`ts/server.ts`) on `http://localhost:8123` (configurable via `PORT`).

---

## `GET http://localhost:8123/api/health` (`GET` / `HEAD`)

Reports server readiness, Gemini Sidekick availability, active primary/fallback models, and build version hash.

| Argument Name | Argument Type | Default Value | Description |
| :--- | :--- | :--- | :--- |
| — | — | — | No path, query, or body parameters. |

**Example:**

```bash
curl -s http://localhost:8123/api/health
```

```json
{
  "ok": true,
  "geminiEnabled": true,
  "model": "gemini-4-neon",
  "fallbackModel": "gemini-3.5-flash",
  "buildVersion": "abc1234"
}
```

---

## `POST http://localhost:8123/api/chat` (`POST`)

Rate-limited Server-Sent Events (SSE) streaming proxy to Google's Gemini Interactions API, anchored to the live ocean scene snapshot and Dive Story Log.

| Argument Name | Argument Type | Default Value | Description |
| :--- | :--- | :--- | :--- |
| `message` | `string` | *(required)* | User question or prompt text. |
| `snapshot` | `object` | *(required)* | Live `ChatEntitySnapshot` (active diver/episode, depth, pressure, temp, X-Ray state). |
| `storyLog` | `array` | `[]` | Optional array of `StoryLogEntry` items for debrief context. |
| `recentTurns` | `array` | `undefined` | Used only on the first turn of a session (when `previousInteractionId` is absent); passed as user-turn context. Optional array of up to 10 `{ role: 'user' \| 'gemini', text }` turns (max 600 chars each, 6,000 chars total) from local history. |
| `previousInteractionId` | `string` | `undefined` | Optional prior interaction ID for multi-turn continuity. |
| `screenshot` | `object` | `undefined` | Optional `{ data, mimeType }` canvas frame for visual Q&A. |

**Example:**

```bash
curl -N -X POST http://localhost:8123/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Why does the narwhal have a tusk?",
    "snapshot": {
      "entityKind": "episode",
      "entityId": "narwhal_tusk_scan",
      "name": "Narwhal",
      "activeDiver": "narwhal",
      "depthLabel": "Arctic Twilight",
      "description": "Spiral sensory tusk",
      "interaction": "Scanning for Arctic cod",
      "phase": "Foraging",
      "currentDepthMeters": 420,
      "pressureAtm": 43,
      "xrayMode": false
    }
  }'
```

---

## `POST http://localhost:8123/api/live-token` (`POST`)

Rate-limited endpoint that mints a single-use, short-lived `v1beta` ephemeral auth token (`auth_tokens/...`) for direct browser-to-Gemini Live API (`models/gemini-4-live`) WebSocket voice Q&A without exposing `GEMINI_API_KEY` to the browser.

| Argument Name | Argument Type | Default Value | Description |
| :--- | :--- | :--- | :--- |
| — | — | — | No path, query, or body parameters. |

**Example:**

```bash
curl -s -X POST http://localhost:8123/api/live-token
```

```json
{
  "token": "auth_tokens/...",
  "model": "models/gemini-4-live",
  "voiceName": "Kore",
  "languageCode": "en-AU",
  "expiresAt": "2026-12-11T19:00:00.000Z"
}
```
