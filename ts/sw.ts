/**
 * @fileoverview Service Worker for the Living Ocean Atlas installable Desktop PWA.
 * Compiled via `tsconfig.sw.json` -> `dist/sw.js` and served at root `/sw.js` scope.
 * Uses pure routing rules from `pwa.ts`: network-first for HTML navigations, cache-first
 * for narration audio clips, stale-while-revalidate for app-shell assets, and bypass for `/api/*`.
 */

/// <reference lib="webworker" />

import {
  AUDIO_CACHE,
  SHELL_CACHE,
  SHELL_PRECACHE_URLS,
  STAMP_CACHE,
  canIgnoreShellSearch,
  classifySwRequest,
  isCurrentCacheName,
} from './pwa.js';

const sw = self as unknown as ServiceWorkerGlobalScope;

sw.addEventListener('install', (event: ExtendableEvent) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      await Promise.allSettled(
        SHELL_PRECACHE_URLS.map(async (url) => {
          const response = await fetch(url, { cache: 'reload' });
          if (response.ok && response.status === 200) {
            await cache.put(url, response);
          }
        })
      );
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
            .filter((key) => !isCurrentCacheName(key))
            .map((staleKey) => caches.delete(staleKey))
        )
      )
      .then(() => sw.clients.claim())
  );
});

/**
 * Network-first handler for top-level HTML navigations (`/` and `/index.html`).
 * Falls back to the precached shell when the user is offline.
 */
async function handleNavigate(request: Request): Promise<Response> {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok && networkResponse.status === 200) {
      await cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch {
    const cachedExact = await cache.match(request);
    if (cachedExact) return cachedExact;
    const cachedIndex = (await cache.match('/index.html')) ?? (await cache.match('/'));
    if (cachedIndex) return cachedIndex;
    return Response.error();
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
 * Stale-while-revalidate handler for static app-shell assets (`/dist/*`, `/styles/*.css`, `/fonts/*`).
 * Returns any cached copy immediately for instant startup while refreshing the cache in the background.
 */
async function handleShell(request: Request): Promise<Response> {
  const cache = await caches.open(SHELL_CACHE);
  const allowIgnoreSearch = canIgnoreShellSearch(request.url);
  const cached =
    (await cache.match(request)) ??
    (allowIgnoreSearch ? await cache.match(request, { ignoreSearch: true }) : undefined);

  const refreshPromise = fetch(request)
    .then(async (networkResponse) => {
      if (networkResponse.ok && networkResponse.status === 200) {
        await cache.put(request, networkResponse.clone());
      }
      return networkResponse;
    })
    .catch(() => null);

  if (cached) {
    void refreshPromise;
    return cached;
  }

  const fresh = await refreshPromise;
  if (fresh) return fresh;
  const offlineFallback = await cache.match(request, { ignoreSearch: true });
  return offlineFallback ?? Response.error();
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
