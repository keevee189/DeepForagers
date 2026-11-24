// Service Worker for DeepForagers Desktop PWA
// Compiled cleanly via tsconfig.sw.json -> dist/sw.js and served at root /sw.js scope.

/// <reference lib="webworker" />

import {
  AUDIO_CACHE,
  SHELL_CACHE,
  SHELL_PRECACHE_URLS,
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

async function handleShell(request: Request): Promise<Response> {
  const cache = await caches.open(SHELL_CACHE);
  const cached = (await cache.match(request)) ?? (await cache.match(request, { ignoreSearch: true }));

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
  return fresh ?? Response.error();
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

  event.respondWith(handleShell(request));
});
