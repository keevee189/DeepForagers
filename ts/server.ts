/**
 * @fileoverview Unified Node.js HTTP server for Living Ocean Atlas.
 * Serves three responsibilities from one process:
 *  1. Strictly allowlisted static asset serving (HTML, CSS, PWA shell, `dist/*`, `audio/*`) with HTTP Range support.
 *  2. `GET /api/health` — runtime Gemini availability, active model, and build version hash.
 *  3. `POST /api/chat` — rate-limited SSE streaming proxy to Google's Gemini Interactions API with capacity fallback.
 *  4. `POST /api/live-token` — rate-limited ephemeral `v1beta` auth token minting for Gemini Live API voice Q&A.
 */

import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  DEFAULT_FALLBACK_GEMINI_MODEL,
  DEFAULT_GEMINI_MODEL,
  MAX_BODY_BYTES,
  SlidingWindowRateLimiter,
  buildQuestionWithRecentTurns,
  buildSystemInstruction,
  getGenerationConfigForModel,
  isRetryableCapacityError,
  validateChatRequest,
} from './chatContext.js';

export interface ChatStreamEvent {
  type: 'delta' | 'done' | 'error';
  text?: string;
  interactionId?: string | null;
  error?: string;
}

export type InteractionInputContent =
  | string
  | Array<
      | { type: 'text'; text: string }
      | { type: 'image'; data: string; mime_type: 'image/jpeg' | 'image/webp' | 'image/png' }
    >;

export interface InteractionStreamArgs {
  model: string;
  input: InteractionInputContent;
  systemInstruction: string;
  previousInteractionId?: string;
  signal: AbortSignal;
}

export type InteractionStreamFn = (
  args: InteractionStreamArgs
) => AsyncIterable<ChatStreamEvent>;

/** Mints a single-use short-lived Gemini Live API ephemeral token string (`auth_tokens/...`). */
export type LiveTokenCreateFn = (args: {
  expireTime: string;
  newSessionExpireTime: string;
}) => Promise<string>;

export interface AppServerOptions {
  rootDir?: string;
  port?: number;
  apiKey?: string;
  model?: string;
  fallbackModel?: string;
  buildVersion?: string;
  trustProxy?: boolean;
  rateLimiter?: SlidingWindowRateLimiter;
  createInteractionStream?: InteractionStreamFn;
  createLiveToken?: LiveTokenCreateFn;
}

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff2': 'font/woff2',
};

const EXACT_STATIC_FILES: ReadonlySet<string> = new Set([
  'index.html',
  'favicon.ico',
  'manifest.webmanifest',
]);

const ALLOWED_STATIC_PREFIXES: readonly string[] = ['dist/', 'audio/', 'icons/', 'fonts/', 'media/'];

// ==================== STATIC ASSET ALLOWLIST & HTTP HELPERS ====================

/** Maps a static file extension to its HTTP Content-Type header value. */
export function mimeTypeForPath(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] ?? 'application/octet-stream';
}

/**
 * Resolves a URL pathname to a strictly allowlisted relative file path inside the repo root.
 * Returns null for secrets/dotfiles (.env, .git), traversal attempts, or unexposed paths.
 */
export function resolveAllowedStaticRelPath(rawPathname: string): string | null {
  if (rawPathname.includes('\0') || rawPathname.includes('\\')) {
    return null;
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(rawPathname);
  } catch {
    return null;
  }

  if (decoded === '/' || decoded === '') {
    return 'index.html';
  }

  const normalized = path.posix.normalize(decoded);
  if (!normalized.startsWith('/') || normalized.includes('..')) {
    return null;
  }

  const rel = normalized.slice(1);
  if (!rel || rel.endsWith('/')) {
    return null;
  }

  const segments = rel.split('/');
  if (segments.some((seg) => !seg || seg === '.' || seg === '..' || seg.startsWith('.'))) {
    return null;
  }

  if (rel === 'sw.js') {
    return 'dist/sw.js';
  }

  if (rel === 'pwa.js') {
    return 'dist/pwa.js';
  }

  if (EXACT_STATIC_FILES.has(rel)) {
    return rel;
  }

  if (rel.startsWith('styles/') && rel.endsWith('.css')) {
    return rel;
  }

  if (ALLOWED_STATIC_PREFIXES.some((prefix) => rel.startsWith(prefix))) {
    return rel;
  }

  return null;
}

/** Serializes a JSON payload with `Cache-Control: no-store` and ends the HTTP response. */
function sendJson(
  res: ServerResponse,
  statusCode: number,
  payload: Record<string, unknown>,
  extraHeaders?: Record<string, string>
): void {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

/** Writes a single Server-Sent Event frame (`delta`, `done`, or `error`) if the stream is still open. */
function writeSseEvent(
  res: ServerResponse,
  eventName: 'delta' | 'done' | 'error',
  data: Record<string, unknown>
): void {
  if (res.writableEnded || res.destroyed) return;
  res.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
}

/** Parses `TRUST_PROXY` env var (`1` or `true` enables trusting `X-Forwarded-For`). */
export function parseTrustProxyEnv(value: string | undefined): boolean {
  const normalized = (value ?? '').trim().toLowerCase();
  return normalized === '1' || normalized === 'true';
}

/** Extracts the client IP for per-IP rate limiting, reading `X-Forwarded-For` only when `trustProxy` is enabled. */
export function getClientIp(req: IncomingMessage, trustProxy = false): string {
  if (trustProxy) {
    const rawFwd = req.headers['x-forwarded-for'];
    const firstHeader = Array.isArray(rawFwd) ? rawFwd[0] : rawFwd;
    if (typeof firstHeader === 'string') {
      const forwardedIp = firstHeader.split(',')[0]?.trim();
      if (forwardedIp) {
        return forwardedIp;
      }
    }
  }
  return req.socket.remoteAddress || 'local';
}

/** Converts raw Gemini/network errors into user-safe messages with any API keys redacted. */
function sanitizeUpstreamError(err: unknown): string {
console.error('[Gemini Upstream Error]', err);
  if (err && typeof err === 'object') {
    const maybeErr = err as { status?: number; message?: string };
    if (maybeErr.status === 429) {
      return 'Gemini is temporarily busy right now. Please wait a few seconds and try again!';
    }
    if (maybeErr.status === 401 || maybeErr.status === 403) {
      return 'The server Gemini API key could not be authorized.';
    }
    if (typeof maybeErr.message === 'string' && maybeErr.message.trim().length > 0) {
      const clean = maybeErr.message.replace(/AIza[0-9A-Za-z_-]+/g, '[redacted]');
      return clean.length > 220 ? `${clean.slice(0, 217)}...` : clean;
    }
  }
  return 'Could not reach Gemini right now. Please try again in a moment.';
}

class PayloadTooLargeError extends Error {}

/** Reads and parses a JSON POST body while enforcing a hard `maxBytes` payload limit. */
async function readJsonBody(req: IncomingMessage, maxBytes: number): Promise<unknown> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > maxBytes) {
      throw new PayloadTooLargeError(`Request body exceeded ${maxBytes} bytes.`);
    }
    chunks.push(buf);
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) {
    return null;
  }
  return JSON.parse(raw) as unknown;
}

// ==================== GEMINI INTERACTIONS PROXY & STATIC SERVER ====================

/** Creates the default `@google/genai` Interactions API streaming adapter with per-model generation config. */
function createDefaultInteractionStream(apiKey: string): InteractionStreamFn {
  const ai = new GoogleGenAI({ apiKey });

  return async function* runInteractionStream(
    args: InteractionStreamArgs
  ): AsyncIterable<ChatStreamEvent> {
    const stream = await ai.interactions.create(
      {
        model: args.model,
        input: args.input,
        system_instruction: args.systemInstruction,
        api_version: 'v1beta',
        ...(args.previousInteractionId
          ? { previous_interaction_id: args.previousInteractionId }
          : {}),
        generation_config: getGenerationConfigForModel(args.model),
        stream: true,
      },
      {
        signal: args.signal,
        retries: { strategy: 'none' },
        timeout_ms: 45_000,
      }
    );

    for await (const event of stream) {
      if (args.signal.aborted) break;

      if (event.event_type === 'step.delta') {
        if (event.delta.type === 'text' && event.delta.text) {
          yield { type: 'delta', text: event.delta.text };
        }
      } else if (event.event_type === 'interaction.completed') {
        yield { type: 'done', interactionId: event.interaction.id ?? null };
      } else if (event.event_type === 'error') {
        yield {
          type: 'error',
          error: event.error?.message || 'Gemini returned a streaming error.',
        };
      }
    }
  };
}

/** Serves allowlisted static assets from `resolvedRoot`, supporting HTTP `HEAD` and byte-Range requests for audio. */
async function handleStaticRequest(
  req: IncomingMessage,
  res: ServerResponse,
  resolvedRoot: string,
  pathname: string
): Promise<void> {
  const relPath = resolveAllowedStaticRelPath(pathname);
  if (!relPath) {
    sendJson(res, 404, { error: 'Not found.' });
    return;
  }

  const fullPath = path.resolve(resolvedRoot, relPath);
  if (!fullPath.startsWith(resolvedRoot + path.sep)) {
    sendJson(res, 404, { error: 'Not found.' });
    return;
  }

  let stat;
  try {
    stat = await fs.stat(fullPath);
  } catch {
    sendJson(res, 404, { error: 'Not found.' });
    return;
  }

  if (!stat.isFile()) {
    sendJson(res, 404, { error: 'Not found.' });
    return;
  }

  const totalSize = stat.size;
  const contentType = mimeTypeForPath(fullPath);
  const method = (req.method || 'GET').toUpperCase();
  const rangeHeader = req.headers.range;

  const extraHeaders: Record<string, string> = {};
  if (relPath === 'dist/sw.js' || relPath === 'dist/pwa.js') {
    extraHeaders['Cache-Control'] = 'no-cache';
    extraHeaders['Service-Worker-Allowed'] = '/';
  } else if (relPath === 'index.html') {
    // `no-cache` still lets the browser store the page and pair it with a newer build's JS on Back.
    extraHeaders['Cache-Control'] = 'no-store';
  } else if (relPath === 'manifest.webmanifest') {
    extraHeaders['Cache-Control'] = 'no-cache';
  } else if (relPath.startsWith('fonts/') || relPath.startsWith('icons/') || relPath.startsWith('media/')) {
    extraHeaders['Cache-Control'] = 'public, max-age=86400';
  }

  if (relPath === 'dist/sw.js') {
    // Worked out per request, so a rebuild without a server restart still reaches browsers.
    const source = await fs.readFile(fullPath, 'utf8');
    const body = Buffer.from(source.replace('__BUILD_ID__', computeBuildVersion(resolvedRoot)));
    res.writeHead(200, { 'Content-Type': contentType, 'Content-Length': String(body.length), ...extraHeaders });
    res.end(method === 'HEAD' ? undefined : body);
    return;
  }

  if (typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=') && totalSize > 0) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (match) {
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(totalSize - 1, Number(match[2])) : totalSize - 1;
      if (Number.isFinite(start) && Number.isFinite(end) && start >= 0 && start <= end && end < totalSize) {
        const chunkLen = end - start + 1;
        res.writeHead(206, {
          'Content-Type': contentType,
          'Accept-Ranges': 'bytes',
          'Content-Range': `bytes ${start}-${end}/${totalSize}`,
          'Content-Length': String(chunkLen),
          ...extraHeaders,
        });
        if (method === 'HEAD') {
          res.end();
          return;
        }
        const fh = await fs.open(fullPath, 'r');
        try {
          const buf = Buffer.allocUnsafe(chunkLen);
          await fh.read(buf, 0, chunkLen, start);
          res.end(buf);
        } finally {
          await fh.close();
        }
        return;
      }
      res.writeHead(416, { 'Content-Range': `bytes */${totalSize}` });
      res.end();
      return;
    }
  }

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': String(totalSize),
    'Accept-Ranges': 'bytes',
    ...extraHeaders,
  });

  if (method === 'HEAD') {
    res.end();
    return;
  }

  const data = await fs.readFile(fullPath);
  res.end(data);
}

/** Computes a build version string from the latest mtime across key frontend assets so clients can detect fresh builds. */
function computeBuildVersion(resolvedRoot: string): string {
  const trackedFiles = [
    'index.html',
    'styles/01-base-shell.css',
    'styles/02-top-bar-popovers.css',
    'styles/03-hud-globe.css',
    'styles/04-story-dock-modals.css',
    'styles/05-fact-card-chat.css',
    'styles/06-field-guide-responsive.css',
    'styles/07-atlas.css',
    'styles/08-voice-landscape.css',
    'styles/09-passport-quiz.css',
    'styles/10-depth-column.css',
    'dist/app.js',
    'dist/sw.js',
  ];
  let latestMtime = 0;
  for (const rel of trackedFiles) {
    try {
      const stat = fsSync.statSync(path.join(resolvedRoot, rel));
      if (stat.mtimeMs > latestMtime) {
        latestMtime = stat.mtimeMs;
      }
    } catch {
      // Ignore missing artifact files (e.g., minimal test fixtures)
    }
  }
  return latestMtime > 0 ? String(Math.floor(latestMtime)) : String(Date.now());
}

interface ServerRouteContext {
  resolvedRoot: string;
  model: string;
  fallbackModel: string;
  buildVersion: string;
  trustProxy: boolean;
  rateLimiter: SlidingWindowRateLimiter;
  interactionRunner: InteractionStreamFn | null;
  liveTokenCreator: LiveTokenCreateFn | null;
  geminiEnabled: boolean;
  primaryCooldownUntilMs: number;
}

/** Creates the default `v1beta` ephemeral auth token minter backed by `@google/genai`. */
function createDefaultLiveTokenCreator(apiKey: string): LiveTokenCreateFn {
  const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: 'v1beta' } });
  return async ({ expireTime, newSessionExpireTime }) => {
    const token = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime,
        newSessionExpireTime,
      },
    });
    if (!token?.name) {
      throw new Error('Gemini authTokens.create returned an empty token name.');
    }
    return token.name;
  };
}

/** Handles `POST /api/live-token`, minting a single-use `v1beta` ephemeral token for Gemini Live voice Q&A. */
async function handleLiveToken(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  ctx: ServerRouteContext
): Promise<void> {
  if (method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed.' }, { Allow: 'POST' });
    return;
  }

  if (!ctx.liveTokenCreator) {
    sendJson(res, 503, {
      error: 'Gemini Voice is offline because GEMINI_API_KEY is not configured on the server.',
    });
    return;
  }

  const limitCheck = ctx.rateLimiter.check(getClientIp(req, ctx.trustProxy));
  if (!limitCheck.allowed) {
    sendJson(
      res,
      429,
      {
        error: 'Whoa, lots of great questions! Take a quick breath and try again in a few seconds.',
        retryAfterSec: limitCheck.retryAfterSec,
      },
      { 'Retry-After': String(limitCheck.retryAfterSec) }
    );
    return;
  }

  try {
    const now = Date.now();
    const expireTime = new Date(now + 30 * 60 * 1000).toISOString();
    const newSessionExpireTime = new Date(now + 2 * 60 * 1000).toISOString();
    const token = await ctx.liveTokenCreator({ expireTime, newSessionExpireTime });
    sendJson(res, 200, {
      token,
      model: 'models/gemini-4-live',
      voiceName: 'Kore',
      languageCode: 'en-AU',
      expiresAt: expireTime,
    });
  } catch (err) {
    console.error('[api/live-token] Failed to create ephemeral token:', err);
    sendJson(res, 502, { error: 'Could not start voice session right now.' });
  }
}

/** Handles `GET`/`HEAD /api/health`, reporting Gemini availability, active models, and build version. */
function handleHealth(
  res: ServerResponse,
  method: string,
  ctx: ServerRouteContext
): void {
  if (method !== 'GET' && method !== 'HEAD') {
    sendJson(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD' });
    return;
  }
  if (method === 'HEAD') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end();
    return;
  }
  sendJson(res, 200, {
    ok: true,
    geminiEnabled: ctx.geminiEnabled,
    model: ctx.model,
    fallbackModel: ctx.fallbackModel && ctx.fallbackModel !== ctx.model ? ctx.fallbackModel : null,
    buildVersion: ctx.buildVersion,
  });
}

/** Handles `POST /api/chat`, enforcing rate limiting, body validation, SSE streaming, and capacity fallback. */
async function handleChat(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  ctx: ServerRouteContext
): Promise<void> {
  if (method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed.' }, { Allow: 'POST' });
    return;
  }

  if (!ctx.interactionRunner) {
    sendJson(res, 503, {
      error: 'Gemini Sidekick is offline because GEMINI_API_KEY is not configured on the server.',
    });
    return;
  }

  const limitCheck = ctx.rateLimiter.check(getClientIp(req, ctx.trustProxy));
  if (!limitCheck.allowed) {
    sendJson(
      res,
      429,
      {
        error: 'Whoa, lots of great questions! Take a quick breath and try again in a few seconds.',
        retryAfterSec: limitCheck.retryAfterSec,
      },
      { 'Retry-After': String(limitCheck.retryAfterSec) }
    );
    return;
  }

  let parsedBody: unknown;
  try {
    parsedBody = await readJsonBody(req, MAX_BODY_BYTES);
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      sendJson(res, 413, { error: err.message });
      return;
    }
    sendJson(res, 400, { error: 'Invalid JSON request body.' });
    return;
  }

  const validated = validateChatRequest(parsedBody);
  if (!validated.ok) {
    sendJson(res, 400, { error: validated.error });
    return;
  }

  const abortController = new AbortController();
  // Attach to response close (NOT req close, which fires right after reading POST body in Node 22)
  res.on('close', () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  });

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders?.();

  const systemInstruction = buildSystemInstruction(
    validated.data.snapshot,
    validated.data.storyLog
  );
  const hasFallback = Boolean(ctx.fallbackModel && ctx.fallbackModel !== ctx.model);
  const candidates =
    hasFallback && Date.now() < ctx.primaryCooldownUntilMs
      ? [ctx.fallbackModel]
      : hasFallback
        ? [ctx.model, ctx.fallbackModel]
        : [ctx.model];

  let terminated = false;

  try {
    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i]!;
      const hasNextCandidate = i + 1 < candidates.length;
      let emittedAnyDelta = false;
      let shouldRetryFallback = false;
      const prevId = validated.data.previousInteractionId;
      const questionText = prevId
        ? validated.data.question
        : buildQuestionWithRecentTurns(validated.data.question, validated.data.recentTurns);
      const input =
        !prevId && validated.data.screenshot
          ? [
              { type: 'text' as const, text: questionText },
              {
                type: 'image' as const,
                data: validated.data.screenshot.data,
                mime_type: validated.data.screenshot.mimeType,
              },
            ]
          : questionText;

      try {
        const stream = ctx.interactionRunner({
          model: candidate,
          input,
          systemInstruction,
          previousInteractionId: prevId,
          signal: abortController.signal,
        });

        for await (const event of stream) {
          if (abortController.signal.aborted) break;

          if (event.type === 'delta' && event.text) {
            emittedAnyDelta = true;
            writeSseEvent(res, 'delta', { text: event.text });
          } else if (event.type === 'done') {
            terminated = true;
            writeSseEvent(res, 'done', {
              interactionId: event.interactionId ?? null,
              modelUsed: candidate,
            });
            break;
          } else if (event.type === 'error') {
            const errText = event.error || 'Gemini returned an error while answering.';
            if (
              hasNextCandidate &&
              !emittedAnyDelta &&
              !abortController.signal.aborted &&
              isRetryableCapacityError(errText)
            ) {
              shouldRetryFallback = true;
              if (candidate === ctx.model) {
                const isQuota = /429|rate limit|quota|resource_exhausted/i.test(errText);
                ctx.primaryCooldownUntilMs = Date.now() + (isQuota ? 5 * 60_000 : 45_000);
              }
              break;
            }
            terminated = true;
            writeSseEvent(res, 'error', { error: errText });
            break;
          }
        }
      } catch (err) {
        if (abortController.signal.aborted) break;
        if (hasNextCandidate && !emittedAnyDelta && isRetryableCapacityError(err)) {
          shouldRetryFallback = true;
          if (candidate === ctx.model) {
            const errStr = err instanceof Error ? err.message : String(err);
            const isQuota =
              (err as { status?: unknown })?.status === 429 ||
              /429|rate limit|quota|resource_exhausted/i.test(errStr);
            ctx.primaryCooldownUntilMs = Date.now() + (isQuota ? 5 * 60_000 : 45_000);
          }
        } else {
          terminated = true;
          writeSseEvent(res, 'error', { error: sanitizeUpstreamError(err) });
          break;
        }
      }

      if (shouldRetryFallback) {
        continue;
      }

      if (!abortController.signal.aborted && !terminated) {
        terminated = true;
        writeSseEvent(res, 'done', { interactionId: null, modelUsed: candidate });
      }
      break;
    }
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
}

/** Handles `GET`/`HEAD` static asset serving with safe fallback 500 error handling. */
async function serveStatic(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  resolvedRoot: string,
  pathname: string
): Promise<void> {
  if (method !== 'GET' && method !== 'HEAD') {
    sendJson(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD' });
    return;
  }

  try {
    await handleStaticRequest(req, res, resolvedRoot, pathname);
  } catch {
    if (!res.headersSent) {
      sendJson(res, 500, { error: 'Internal server error.' });
    } else if (!res.writableEnded) {
      res.end();
    }
  }
}

/** Constructs the unified HTTP server handling `/api/health`, SSE `/api/chat` (with model fallback), and static files. */
export function createAppServer(options: AppServerOptions = {}): http.Server {
  const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const resolvedRoot = path.resolve(options.rootDir ?? defaultRoot);
  const apiKey = (options.apiKey ?? process.env.GEMINI_API_KEY ?? '').trim();
  const model = (options.model ?? process.env.GEMINI_MODEL ?? DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL;
  const rawFallback =
    options.fallbackModel !== undefined
      ? options.fallbackModel
      : (process.env.GEMINI_FALLBACK_MODEL ?? DEFAULT_FALLBACK_GEMINI_MODEL);
  const fallbackModel = rawFallback.trim();
  const buildVersion = (options.buildVersion ?? computeBuildVersion(resolvedRoot)).trim();
  const trustProxy = options.trustProxy ?? parseTrustProxyEnv(process.env.TRUST_PROXY);
  const rateLimiter = options.rateLimiter ?? new SlidingWindowRateLimiter(20, 60_000);
  const interactionRunner: InteractionStreamFn | null =
    options.createInteractionStream ?? (apiKey ? createDefaultInteractionStream(apiKey) : null);
  const liveTokenCreator: LiveTokenCreateFn | null =
    options.createLiveToken ?? (apiKey ? createDefaultLiveTokenCreator(apiKey) : null);

  const ctx: ServerRouteContext = {
    resolvedRoot,
    model,
    fallbackModel,
    buildVersion,
    trustProxy,
    rateLimiter,
    interactionRunner,
    liveTokenCreator,
    geminiEnabled: Boolean(interactionRunner),
    primaryCooldownUntilMs: 0,
  };

  return http.createServer(async (req, res) => {
    const method = (req.method || 'GET').toUpperCase();
    let url: URL;
    try {
      url = new URL(req.url || '/', 'http://localhost');
    } catch {
      sendJson(res, 400, { error: 'Malformed request URL.' });
      return;
    }

    const { pathname } = url;

    if (pathname === '/api/health') {
      handleHealth(res, method, ctx);
      return;
    }

    if (pathname === '/api/chat') {
      await handleChat(req, res, method, ctx);
      return;
    }

    if (pathname === '/api/live-token') {
      await handleLiveToken(req, res, method, ctx);
      return;
    }

    await serveStatic(req, res, method, ctx.resolvedRoot, pathname);
  });
}

/** Reads environment configuration (`PORT`, `GEMINI_API_KEY`, model overrides) and starts listening. */
export function startCliServer(): http.Server {
  const portRaw = Number(process.env.PORT ?? '8123');
  const port = Number.isFinite(portRaw) && portRaw > 0 ? portRaw : 8123;
  const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
  const model = (process.env.GEMINI_MODEL ?? DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL;
  const fallbackModel = (
    process.env.GEMINI_FALLBACK_MODEL ?? DEFAULT_FALLBACK_GEMINI_MODEL
  ).trim();

  const trustProxy = parseTrustProxyEnv(process.env.TRUST_PROXY);

  const server = createAppServer({ port, apiKey, model, fallbackModel, trustProxy });
  server.listen(port, () => {
    const fallbackNote =
      fallbackModel && fallbackModel !== model ? `, fallback: ${fallbackModel}` : '';
    const geminiBadge = apiKey
      ? `enabled (model: ${model}${fallbackNote})`
      : 'offline (set GEMINI_API_KEY in .env to enable Ask Gemini)';
    console.log(`Living Ocean Atlas listening at http://localhost:${port}/`);
    console.log(`Gemini Sidekick: ${geminiBadge}`);
  });
  return server;
}

const isDirectExecution =
  Boolean(process.argv[1]) &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]!);

if (isDirectExecution) {
  startCliServer();
}
