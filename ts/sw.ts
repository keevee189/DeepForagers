/**
 * @fileoverview Service Worker for the Living Ocean Atlas installable Desktop PWA.
 * Compiled via `tsconfig.sw.json` -> `dist/sw.js` and served at root `/sw.js` scope.
 * Uses pure routing rules from `pwa.ts`: HTML and app-shell assets come only from this worker's
 * own saved build, audio and stamps are cached on first use, and `/api/*` is bypassed.
 */

/// <reference lib="webworker" />

import {
  AUDIO_CACHE,
  SHELL_PRECACHE_URLS,
  STAMP_CACHE,
  canIgnoreShellSearch,
  classifySwRequest,
  isCurrentCacheName,
  shellCacheName,
} from './pwa.js';

const sw = self as unknown as ServiceWorkerGlobalScope;

/** `ts/server.ts` replaces this placeholder with the build version when it serves `/sw.js`. */
const BUILD_ID = '__BUILD_ID__';
const SHELL = shellCacheName(BUILD_ID);

/** All or nothing: if any file fails, this install fails and the previous worker keeps its complete build. */
sw.addEventListener('install', (event: ExtendableEvent) => {
  event.waitUntil(
    caches.open(SHELL).then(async (cache) => {
      await cache.addAll(SHELL_PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' })));
      await sw.skipWaiting();
    })
  );
});

sw.addEventListener('activate', (event: ExtendableEvent) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !isCurrentCacheName(key, BUILD_ID))
            .map((staleKey) => caches.delete(staleKey))
        )
      )
      .then(() => sw.clients.claim())
  );
});

/**
 * Answers `/` and `/index.html` (any query) with this build's saved HTML, so it always matches the
 * JS from `handleShell`. Other addresses opened directly go to the network.
 */
async function handleNavigate(request: Request): Promise<Response> {
  const cache = await caches.open(SHELL);
  const savedIndex = await cache.match('/index.html');
  const { pathname } = new URL(request.url);
  if (savedIndex && (pathname === '/' || pathname === '/index.html')) return savedIndex;
  try {
    return await fetch(request, { cache: 'no-store' });
  } catch {
    return savedIndex ?? Response.error();
  }
}

/**
 * Cache-first handler for studio narration `.wav` clips under `/audio/`.
 * Clips are immutable once generated, so serving from `AUDIO_CACHE` avoids repeat downloads.
 */
async function handleAudio(request: Request): Promise<Response> {
  const cache = await caches.open(AUDIO_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  const networkResponse = await fetch(request);
  if (networkResponse.ok && networkResponse.status === 200) {
    await cache.put(request, networkResponse.clone());
  }
  return networkResponse;
}

/**
 * Cache-first handler for passport stamp `.png` assets under `/icons/stamps/`.
 * Cached lazily on first view in `STAMP_CACHE` so initial PWA install stays fast.
 */
async function handleStamp(request: Request): Promise<Response> {
  const cache = await caches.open(STAMP_CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;

  const networkResponse = await fetch(request);
  if (networkResponse.ok && networkResponse.status === 200) {
    await cache.put(request, networkResponse.clone());
  }
  return networkResponse;
}

/**
 * Cache-first handler for static app-shell assets (`/dist/*`, `/styles/*.css`, `/fonts/*`).
 * Never writes to the cache: refreshing files one by one would mix two builds.
 */
async function handleShell(request: Request): Promise<Response> {
  const cache = await caches.open(SHELL);
  const cached = await cache.match(request, { ignoreSearch: canIgnoreShellSearch(request.url) });
  if (cached) return cached;
  try {
    return await fetch(request);
  } catch {
    return (await cache.match(request, { ignoreSearch: true })) ?? Response.error();
  }
}

sw.addEventListener('fetch', (event: FetchEvent) => {
  const { request } = event;
  const url = new URL(request.url);
  const strategy = classifySwRequest({
    pathname: url.pathname,
    method: request.method,
    mode: request.mode,
    hasRangeHeader: request.headers.has('range'),
    sameOrigin: url.origin === sw.location.origin,
  });

  if (strategy === 'bypass') {
    return;
  }

  if (strategy === 'navigate') {
    event.respondWith(handleNavigate(request));
    return;
  }

  if (strategy === 'audio') {
    event.respondWith(handleAudio(request));
    return;
  }

  if (strategy === 'stamp') {
    event.respondWith(handleStamp(request));
    return;
  }

  event.respondWith(handleShell(request));
});
