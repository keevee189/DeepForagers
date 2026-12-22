# DeepForagers Backend API Documentation

DeepForagers runs as a unified single-process Node.js HTTP server (`dist-server/server.js`, default `http://localhost:8123`) serving both static frontend assets and the Gemini Marine Guide API endpoints below.

---

## `GET` `http://localhost:8123/api/health`

Reports whether the server is healthy and whether live Gemini Sidekick chat is enabled (`GEMINI_API_KEY` configured in `.env` or environment).

### Arguments

| Argument Name | Argument Type | Default Value | Description |
| :--- | :--- | :--- | :--- |
| *(none)* | — | — | No path, query, or body parameters accepted |

### Response Fields (`200 OK`, `application/json`)

- `ok` (`boolean`): Always `true` when the HTTP server is responsive.
- `geminiEnabled` (`boolean`): `true` when a server-side `GEMINI_API_KEY` is configured; `false` triggers graceful offline fallback in the UI.
- `model` (`string`): Configured primary Gemini Interactions API model identifier (default `"gemini-4-hydrogen"`).
- `fallbackModel` (`string | null`): Configured fallback Gemini model used automatically if the primary model hits `429`/`503` capacity limits before streaming begins (default `"gemini-3.5-flash-lite"`, or `null` when equal to `model`/disabled).
- `buildVersion` (`string`): Server frontend/PWA build fingerprint derived from the latest built asset modification timestamp (`index.html`, `styles/*.css`, `dist/app.js`, `dist/sw.js`), used by installed PWAs to detect new server deployments in the background.

### Invocation Examples

```bash
curl -s http://localhost:8123/api/health
```

```json
{
  "ok": true,
  "geminiEnabled": true,
  "model": "gemini-4-hydrogen",
  "fallbackModel": "gemini-3.5-flash-lite",
  "buildVersion": "1795541000000"
}
```

---

## `POST` `http://localhost:8123/api/chat`

Streams a kid-friendly, live-telemetry-grounded answer from the Google Gemini Interactions API as Server-Sent Events (`text/event-stream`), optionally continuing a stateful conversation via `previousInteractionId`.

### Arguments (`application/json` body, max `196,608` bytes)

| Argument Name | Argument Type | Default Value | Description |
| :--- | :--- | :--- | :--- |
| `question` | `string` (required) | — | Non-empty user question (`1–600` characters after trimming) |
| `previousInteractionId` | `string \| undefined` | `undefined` | Prior Gemini `interactionId` returned in the `done` SSE event to continue multi-turn context |
| `screenshot` | `object \| undefined` | `undefined` | Optional live canvas JPEG/WebP/PNG frame (`{ data: base64, mimeType }`, sent on turn 1) |
| `storyLog` | `StoryLogEntry[] \| undefined` | `undefined` | Optional chronological turn-by-turn dive/episode story archive (up to `30` entries of `{ timeLabel, title, text, phase?, depthMeters?, oxygenPct?, bpm? }`, sent on turn 1 for Dive Story Debrief sessions) |
| `snapshot` | `object` (required) | — | Live simulation & clicked entity context object described below |
| `snapshot.entityKind` | `'diver' \| 'prey' \| 'creature' \| 'episode_feature' \| 'scene' \| 'story_log'` (required) | — | Category of clicked ocean subject or debrief session |
| `snapshot.entityId` | `string` (required) | — | Catalog identifier (e.g. `'whale'`, `'colossal_squid'`, `'yeti_crab'`, `'black_smoker'`) |
| `snapshot.name` | `string` (required) | — | Display name shown on the fact card |
| `snapshot.depthLabel` | `string` (required) | — | Habitat or ocean zone label |
| `snapshot.description` | `string` (required) | — | Core biology/physics fact description |
| `snapshot.interaction` | `string` (required) | — | How the active diver interacts with this entity |
| `snapshot.huntFact` | `string \| undefined` | `undefined` | Optional prey hunting note |
| `snapshot.activeDiver` | `'whale' \| 'seal' \| 'weddell' \| 'narwhal'` (required) | — | Currently active hero diver in the simulation |
| `snapshot.phase` | `string` (required) | — | Current dive phase (`BREACHING`, `DESCENDING`, `HUNTING`, `SLEEPING`, `ASCENDING`, etc.) |
| `snapshot.episodeKind` | `'brinicle' \| 'hydrothermal' \| null` | `null` | Active Rare Ocean Episode identifier, if watching one |
| `snapshot.episodeChapter` | `string \| null` | `null` | Active Rare Episode chapter title, if watching one |
| `snapshot.currentDepthMeters` | `number` (required) | — | Live simulated dive depth in meters |
| `snapshot.pressureAtm` | `number` (required) | — | Live hydrostatic pressure in atmospheres |
| `snapshot.tempC` | `number` (required) | — | Live local water temperature in `°C` |
| `snapshot.xrayMode` | `boolean` (required) | `false` | Whether X-Ray Physiology View is currently toggled on |

### SSE Event Stream (`200 OK`, `text/event-stream`)

- `event: delta` → `data: {"text":"..."}` — Incremental response text chunk.
- `event: done` → `data: {"interactionId":"...","modelUsed":"gemini-4-hydrogen"}` — Stream completed cleanly; pass `interactionId` back as `previousInteractionId` for follow-up turns (`modelUsed` reports the model that answered, including fallback `"gemini-3.5-flash-lite"` during upstream capacity/quota spikes).
- `event: error` → `data: {"error":"..."}` — Mid-stream upstream error message (keys/stacks never exposed).

### Error Status Codes (`application/json`)

- `400 Bad Request`: Invalid JSON or failed payload/snapshot validation.
- `405 Method Not Allowed`: Non-`POST` method on `/api/chat`.
- `413 Payload Too Large`: Request body exceeded `8,192` bytes.
- `429 Too Many Requests`: Per-IP sliding-window rate limit exceeded (`20` requests / `60 s`); includes `Retry-After` header.
- `503 Service Unavailable`: Server started without `GEMINI_API_KEY`.

### Invocation Examples

**Start a grounded creature question (turn 1):**

```bash
curl -N -X POST http://localhost:8123/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "question": "Why doesn'\''t 380°C water boil down here?",
    "snapshot": {
      "entityKind": "episode_feature",
      "entityId": "black_smoker",
      "name": "Antarctic Black Smokers & East Scotia Ridge Vents",
      "depthLabel": "Abyssal Volcanic Rift • 2,400 m (241 atm)",
      "description": "Volcanic mineral chimneys blast out 380°C iron-sulfide plumes.",
      "interaction": "Yeti Crabs wave hairy claws to farm chemosynthetic bacteria without sunlight.",
      "activeDiver": "seal",
      "phase": "HUNTING",
      "episodeKind": "hydrothermal",
      "episodeChapter": "380°C Plume",
      "currentDepthMeters": 2380,
      "pressureAtm": 239,
      "tempC": 3.4,
      "xrayMode": false
    }
  }'
```

**Sample SSE response stream:**

```text
event: delta
data: {"text":"Down at 2,380 meters, the ocean presses down with "}

event: delta
data: {"text":"the weight of hundreds of cars stacked on every square foot, squeezing water molecules so tightly they cannot pop into steam bubbles!"}

event: done
data: {"interactionId":"v1_interaction_abc123"}
```

**Continue the conversation with a follow-up question (turn 2):**

```bash
curl -N -X POST http://localhost:8123/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "question": "And how close can Yeti Crabs get to it?",
    "previousInteractionId": "v1_interaction_abc123",
    "snapshot": {
      "entityKind": "episode_feature",
      "entityId": "black_smoker",
      "name": "Antarctic Black Smokers & East Scotia Ridge Vents",
      "depthLabel": "Abyssal Volcanic Rift • 2,400 m (241 atm)",
      "description": "Volcanic mineral chimneys blast out 380°C iron-sulfide plumes.",
      "interaction": "Yeti Crabs wave hairy claws to farm chemosynthetic bacteria without sunlight.",
      "activeDiver": "seal",
      "phase": "HUNTING",
      "episodeKind": "hydrothermal",
      "episodeChapter": "380°C Plume",
      "currentDepthMeters": 2380,
      "pressureAtm": 239,
      "tempC": 3.4,
      "xrayMode": false
    }
  }'
```
