/**
 * @fileoverview Browser-side HTTP/SSE client for the Living Ocean Atlas Gemini Sidekick API.
 * Communicates with `/api/health` (feature availability & build version) and streams
 * incremental response deltas from `POST /api/chat` over Server-Sent Events (SSE).
 */

import type { ChatEntitySnapshot, ChatScreenshot, StoryLogEntry } from './chatContext.js';
import type { RecentChatTurn } from './chatHistory.js';

export interface ChatHealthResponse {
  ok: boolean;
  geminiEnabled: boolean;
  model: string;
  buildVersion?: string;
}

export interface StreamChatOptions {
  question: string;
  snapshot: ChatEntitySnapshot;
  previousInteractionId?: string;
  screenshot?: ChatScreenshot;
  storyLog?: readonly StoryLogEntry[];
  recentTurns?: readonly RecentChatTurn[];
  signal?: AbortSignal;
  onDelta: (text: string) => void;
  onDone: (interactionId: string | null) => void;
  onError: (message: string) => void;
}

/**
 * Probes `GET /api/health` to check whether the backend Gemini proxy is online,
 * configured with an API key, and running a newer build version. Never throws.
 */
export async function fetchChatHealth(): Promise<ChatHealthResponse> {
  try {
    const res = await fetch('/api/health', {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      return { ok: false, geminiEnabled: false, model: '' };
    }
    const data = (await res.json()) as Partial<ChatHealthResponse>;
    const buildVersion =
      typeof data.buildVersion === 'string' && data.buildVersion.trim()
        ? data.buildVersion.trim()
        : undefined;
    return {
      ok: Boolean(data.ok),
      geminiEnabled: Boolean(data.geminiEnabled),
      model: typeof data.model === 'string' ? data.model : '',
      buildVersion,
    };
  } catch {
    return { ok: false, geminiEnabled: false, model: '' };
  }
}

/**
 * Parses a single raw SSE frame (`event:` + `data:` lines) and invokes the matching
 * streaming callback (`onDelta`, `onDone`, or `onError`).
 */
function dispatchSseFrame(
  rawFrame: string,
  callbacks: Pick<StreamChatOptions, 'onDelta' | 'onDone' | 'onError'>,
  state: { finished: boolean }
): void {
  const lines = rawFrame.split(/\r?\n/);
  let eventName = 'message';
  const dataLines: string[] = [];

  for (const line of lines) {
    if (!line || line.startsWith(':')) continue;
    if (line.startsWith('event:')) {
      eventName = line.slice('event:'.length).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice('data:'.length).trimStart());
    }
  }

  if (dataLines.length === 0) return;
  const payloadStr = dataLines.join('\n');

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(payloadStr) as Record<string, unknown>;
  } catch {
    return;
  }

  if (eventName === 'delta') {
    if (typeof parsed.text === 'string' && parsed.text.length > 0) {
      callbacks.onDelta(parsed.text);
    }
  } else if (eventName === 'done') {
    state.finished = true;
    const interactionId =
      typeof parsed.interactionId === 'string' && parsed.interactionId.length > 0
        ? parsed.interactionId
        : null;
    callbacks.onDone(interactionId);
  } else if (eventName === 'error') {
    state.finished = true;
    const msg =
      typeof parsed.error === 'string' && parsed.error.trim().length > 0
        ? parsed.error
        : 'Kame had trouble answering just now. Try again!';
    callbacks.onError(msg);
  }
}

/**
 * Sends a user question + live entity telemetry snapshot to `POST /api/chat` and streams
 * SSE text chunks into `onDelta` until completion (`onDone`), error (`onError`), or abort.
 */
export async function streamChatQuestion(options: StreamChatOptions): Promise<void> {
  const {
    question,
    snapshot,
    previousInteractionId,
    screenshot,
    storyLog,
    recentTurns,
    signal,
    onDelta,
    onDone,
    onError,
  } = options;

  let res: Response;
  try {
    res = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({
        question,
        snapshot,
        ...(previousInteractionId ? { previousInteractionId } : {}),
        ...(screenshot ? { screenshot } : {}),
        ...(storyLog && storyLog.length > 0 ? { storyLog } : {}),
        ...(!previousInteractionId && recentTurns && recentTurns.length > 0 ? { recentTurns } : {}),
      }),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return;
    onError('Could not reach the Living Ocean Atlas server. Check that it is running.');
    return;
  }

  if (!res.ok) {
    let errMsg = `Gemini request failed (${res.status}).`;
    try {
      const payload = (await res.json()) as { error?: unknown };
      if (typeof payload.error === 'string' && payload.error.trim().length > 0) {
        errMsg = payload.error;
      }
    } catch {
      // ignore non-JSON error body
    }
    onError(errMsg);
    return;
  }

  if (!res.body) {
    onError('Streaming response was empty.');
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  const state = { finished: false };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (value) {
        buffer += decoder.decode(value, { stream: !done });
        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() ?? '';
        for (const frame of frames) {
          if (frame.trim().length > 0) {
            dispatchSseFrame(frame, { onDelta, onDone, onError }, state);
          }
        }
      }
      if (done) break;
    }

    buffer += decoder.decode();
    if (buffer.trim().length > 0) {
      dispatchSseFrame(buffer, { onDelta, onDone, onError }, state);
    }

    if (!state.finished && !signal?.aborted) {
      onDone(null);
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return;
    if (!signal?.aborted && !state.finished) {
      onError('Connection interrupted while reading Gemini response.');
    }
  } finally {
    reader.releaseLock();
  }
}
