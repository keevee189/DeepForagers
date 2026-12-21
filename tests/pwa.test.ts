import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import {
  AUDIO_CACHE,
  SHELL_CACHE,
  SHELL_PRECACHE_URLS,
  STAMP_CACHE,
  canIgnoreShellSearch,
  classifySwRequest,
  isCurrentCacheName,
  shouldReloadForBuildVersion,
} from '../ts/pwa.js';
import { createAppServer, resolveAllowedStaticRelPath } from '../ts/server.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

describe('PWA Service Worker Routing & Cache Helpers (ts/pwa.ts)', () => {
  it('bypasses API routes, non-GET requests, Range requests, SW script, and cross-origin requests', () => {
    assert.equal(classifySwRequest({ pathname: '/api/health', method: 'GET' }), 'bypass');
    assert.equal(classifySwRequest({ pathname: '/api/chat', method: 'POST' }), 'bypass');
    assert.equal(classifySwRequest({ pathname: '/sw.js', method: 'GET' }), 'bypass');
    assert.equal(classifySwRequest({ pathname: '/pwa.js', method: 'GET' }), 'bypass');
    assert.equal(
      classifySwRequest({
        pathname: '/audio/narration/launch_whale.wav',
        method: 'GET',
        hasRangeHeader: true,
      }),
      'bypass'
    );
    assert.equal(
      classifySwRequest({
        pathname: '/styles/01-base-shell.css',
        method: 'GET',
        sameOrigin: false,
      }),
      'bypass'
    );
  });

  it('classifies navigation, lazy audio, and static app-shell assets accurately', () => {
    assert.equal(
      classifySwRequest({ pathname: '/', method: 'GET', mode: 'navigate' }),
      'navigate'
    );
    assert.equal(classifySwRequest({ pathname: '/index.html', method: 'GET' }), 'navigate');
    assert.equal(
      classifySwRequest({ pathname: '/audio/narration/launch_whale.wav', method: 'GET' }),
      'audio'
    );
    assert.equal(classifySwRequest({ pathname: '/styles/01-base-shell.css', method: 'GET' }), 'shell');
    assert.equal(classifySwRequest({ pathname: '/styles/notes.txt', method: 'GET' }), 'bypass');
    assert.equal(classifySwRequest({ pathname: '/manifest.webmanifest', method: 'GET' }), 'shell');
    assert.equal(classifySwRequest({ pathname: '/dist/app.js', method: 'GET' }), 'shell');
    assert.equal(classifySwRequest({ pathname: '/icons/icon-192.png', method: 'GET' }), 'shell');
    assert.equal(classifySwRequest({ pathname: '/icons/stamps/kame-medallion.png', method: 'GET' }), 'shell');
    assert.equal(classifySwRequest({ pathname: '/icons/stamps/certified-by-kame.png', method: 'GET' }), 'shell');
    assert.equal(classifySwRequest({ pathname: '/icons/stamps/whale-gold.png', method: 'GET' }), 'stamp');
    assert.equal(classifySwRequest({ pathname: '/fonts/outfit-latin.woff2', method: 'GET' }), 'shell');
    assert.equal(classifySwRequest({ pathname: '/media/quick-tour/slide-1.jpg', method: 'GET' }), 'bypass');
    assert.equal(classifySwRequest({ pathname: '/media/quick-tour/slide-1.mp4', method: 'GET' }), 'bypass');
  });

  it('maintains valid cache identifiers and precache list without caching narration WAVs, stamps, or API paths upfront', () => {
    assert.equal(isCurrentCacheName(SHELL_CACHE), true);
    const verMatch = /^deepforagers-shell-v(\d+)$/.exec(SHELL_CACHE);
    assert.ok(verMatch && Number(verMatch[1]) >= 101, 'SHELL_CACHE bumped past v100 for current release');
    assert.equal(isCurrentCacheName(AUDIO_CACHE), true);
    assert.equal(isCurrentCacheName(STAMP_CACHE), true);
    assert.equal(isCurrentCacheName('deepforagers-old-v0'), false);
    assert.ok(SHELL_PRECACHE_URLS.includes('/manifest.webmanifest'));
    assert.ok(SHELL_PRECACHE_URLS.includes('/fonts/outfit-latin.woff2'));
    assert.ok(SHELL_PRECACHE_URLS.includes('/fonts/plus-jakarta-sans-latin.woff2'));
    assert.ok(SHELL_PRECACHE_URLS.every((u) => !u.startsWith('/audio/') && !u.startsWith('/api/') && !u.startsWith('/media/')));
  });

  it('detects build version changes safely without false reloads on empty or matching values', () => {
    assert.equal(shouldReloadForBuildVersion(null, '100'), false);
    assert.equal(shouldReloadForBuildVersion('100', undefined), false);
    assert.equal(shouldReloadForBuildVersion('100', ''), false);
    assert.equal(shouldReloadForBuildVersion('100', ' 100 '), false);
    assert.equal(shouldReloadForBuildVersion('100', '101'), true);
  });

  it('guards { ignoreSearch: true } so versioned ?v= requests never match stale cache entries online', () => {
    assert.equal(canIgnoreShellSearch('/styles/01-base-shell.css?v=63'), false);
    assert.equal(canIgnoreShellSearch('https://example.com/dist/app.js?v=45'), false);
    assert.equal(canIgnoreShellSearch('/styles/01-base-shell.css?foo=1&v=2'), false);
    assert.equal(canIgnoreShellSearch('/styles/01-base-shell.css'), true);
    assert.equal(canIgnoreShellSearch('/dist/app.js'), true);
    assert.equal(canIgnoreShellSearch('/styles/01-base-shell.css?utm=test'), true);
  });

  it('keeps SHELL_PRECACHE_URLS in exact parity with all compiled browser modules in dist/', () => {
    const distDir = path.join(REPO_ROOT, 'dist');
    const compiledModules: string[] = [];

    const walk = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (entry.isFile() && entry.name.endsWith('.js')) {
          const relPosix = path.relative(REPO_ROOT, full).split(path.sep).join('/');
          const webPath = `/${relPosix}`;
          if (webPath !== '/dist/sw.js') {
            compiledModules.push(webPath);
          }
        }
      }
    };

    walk(distDir);
    assert.ok(compiledModules.length > 0, 'Expected compiled browser modules under dist/');

    const precachedDistPaths = new Set(
      SHELL_PRECACHE_URLS.map((u) => u.split('?')[0]!).filter((u) => u.startsWith('/dist/'))
    );
    const compiledSet = new Set(compiledModules);

    const missingFromPrecache = compiledModules.filter((m) => !precachedDistPaths.has(m));
    assert.deepEqual(
      missingFromPrecache,
      [],
      `Compiled dist/ modules missing from SHELL_PRECACHE_URLS: ${missingFromPrecache.join(', ')}`
    );

    const staleInPrecache = [...precachedDistPaths].filter((p) => !compiledSet.has(p));
    assert.deepEqual(
      staleInPrecache,
      [],
      `Stale /dist/ entries in SHELL_PRECACHE_URLS with no compiled file: ${staleInPrecache.join(', ')}`
    );
  });
});

describe('PWA Manifest, Icons, Local Fonts & Service Worker Serving (ts/server.ts)', () => {
  it('resolves PWA static allowlist routes safely while still blocking secrets', () => {
    assert.equal(resolveAllowedStaticRelPath('/manifest.webmanifest'), 'manifest.webmanifest');
    assert.equal(resolveAllowedStaticRelPath('/sw.js'), 'dist/sw.js');
    assert.equal(resolveAllowedStaticRelPath('/pwa.js'), 'dist/pwa.js');
    assert.equal(resolveAllowedStaticRelPath('/icons/icon-192.png'), 'icons/icon-192.png');
    assert.equal(resolveAllowedStaticRelPath('/fonts/outfit-latin.woff2'), 'fonts/outfit-latin.woff2');
    assert.equal(resolveAllowedStaticRelPath('/.env'), null);
  });

  it('serves /manifest.webmanifest, /sw.js, /pwa.js, local fonts, and PNG icons with proper PWA headers', async () => {
    const server = createAppServer({ rootDir: REPO_ROOT, apiKey: '' });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = (server.address() as AddressInfo).port;
    const base = `http://127.0.0.1:${port}`;

    try {
      const manifestRes = await fetch(`${base}/manifest.webmanifest`);
      assert.equal(manifestRes.status, 200);
      assert.ok(
        (manifestRes.headers.get('content-type') || '').includes('application/manifest+json')
      );
      assert.equal(manifestRes.headers.get('cache-control'), 'no-cache');
      const manifestJson = (await manifestRes.json()) as {
        display: string;
        icons: Array<{ src: string }>;
      };
      assert.equal(manifestJson.display, 'standalone');
      assert.ok(manifestJson.icons.some((icon) => icon.src === '/icons/icon-192.png'));

      const swRes = await fetch(`${base}/sw.js`);
      assert.equal(swRes.status, 200);
      assert.ok((swRes.headers.get('content-type') || '').includes('application/javascript'));
      assert.equal(swRes.headers.get('cache-control'), 'no-cache');
      assert.equal(swRes.headers.get('service-worker-allowed'), '/');

      const pwaRes = await fetch(`${base}/pwa.js`);
      assert.equal(pwaRes.status, 200);
      assert.ok((pwaRes.headers.get('content-type') || '').includes('application/javascript'));

      const iconRes = await fetch(`${base}/icons/icon-192.png`);
      assert.equal(iconRes.status, 200);
      assert.equal(iconRes.headers.get('content-type'), 'image/png');

      const fontRes = await fetch(`${base}/fonts/outfit-latin.woff2`);
      assert.equal(fontRes.status, 200);
      assert.equal(fontRes.headers.get('content-type'), 'font/woff2');

      const envRes = await fetch(`${base}/.env`);
      assert.equal(envRes.status, 404);

      const healthRes = await fetch(`${base}/api/health`);
      assert.equal(healthRes.status, 200);
      const healthJson = (await healthRes.json()) as { ok: boolean; buildVersion?: string };
      assert.equal(healthJson.ok, true);
      assert.equal(typeof healthJson.buildVersion, 'string');
      assert.ok((healthJson.buildVersion ?? '').length > 0);
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });

  it('exposes explicit buildVersion override on GET /api/health', async () => {
    const server = createAppServer({
      rootDir: REPO_ROOT,
      apiKey: '',
      buildVersion: 'v-custom-42',
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = (server.address() as AddressInfo).port;
    const base = `http://127.0.0.1:${port}`;

    try {
      const healthRes = await fetch(`${base}/api/health`);
      assert.equal(healthRes.status, 200);
      const healthJson = (await healthRes.json()) as { buildVersion?: string };
      assert.equal(healthJson.buildVersion, 'v-custom-42');
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });
});
