/**
 * @fileoverview Headless Chromium regression tests for app updates: one address serves an old
 * build and then a new one that renames a required element in both its HTML and its JS.
 * Pairing HTML from one build with JS from the other throws at start-up.
 */

import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { SHELL_CACHE } from '../../ts/pwa.js';
import { createAppServer } from '../../ts/server.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const OLD_ID = 'quick-tour-icon';
const NEW_ID = 'quick-tour-glyph';
const EPISODE = '/?episode=brinicle&test=true';
const ATLAS = '/?atlas=california_current';
/** A module that only the `moved` build has, so no older cache can answer for it. */
const MOVED_MODULE = '/dist/app/domCacheMoved.js';

/** Behaves like the workers released before this fix: HTML from the network, JS from its cache. */
const LEGACY_WORKER = `
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  if (!new URL(event.request.url).pathname.startsWith('/dist/')) return;
  event.respondWith(caches.open('${SHELL_CACHE}').then(async (cache) => {
    const cached = await cache.match(event.request);
    if (cached) return cached;
    const response = await fetch(event.request);
    await cache.put(event.request, response.clone());
    return response;
  }));
});
`;

interface Session {
  context: BrowserContext;
  page: Page;
  errors: string[];
  /** Page loads since the last call. */
  takeLoads: () => number;
}

let tempDir = '';
let browser: Browser | null = null;
let front: http.Server | null = null;
let current: http.Server | null = null;
let baseUrl = '';
/** Answers 404 to the page's next request for `MOVED_MODULE`, then clears itself. */
let failMovedModuleOnce = false;
let nextMtimeS = Math.floor(Date.now() / 1000);

/** Copies the built app and applies `edit` to `index.html` and every file in `dist/`. */
function makeBuild(name: string, edit: (text: string, rel: string) => string): string {
  const root = path.join(tempDir, name);
  fs.mkdirSync(root);
  for (const rel of ['index.html', 'manifest.webmanifest', 'dist', 'styles']) {
    fs.cpSync(path.join(REPO_ROOT, rel), path.join(root, rel), { recursive: true });
  }
  for (const rel of ['icons', 'fonts', 'media']) {
    fs.symlinkSync(path.join(REPO_ROOT, rel), path.join(root, rel));
  }
  const files = fs
    .readdirSync(path.join(root, 'dist'), { recursive: true, encoding: 'utf8' })
    .filter((rel) => rel.endsWith('.js'))
    .map((rel) => path.join('dist', rel));
  for (const rel of ['index.html', ...files]) {
    const full = path.join(root, rel);
    const text = fs.readFileSync(full, 'utf8');
    const edited = edit(text, rel);
    if (edited !== text) fs.writeFileSync(full, edited);
  }
  nextMtimeS += 10;
  fs.utimesSync(path.join(root, 'index.html'), nextMtimeS, nextMtimeS);
  return root;
}

/** Puts a build live at the shared address, or takes the site down with `null`. */
function serve(root: string | null): void {
  current = root ? createAppServer({ rootDir: root, apiKey: '' }) : null;
}

async function openSession(serviceWorkers: 'allow' | 'block'): Promise<Session> {
  assert.ok(browser);
  const context = await browser.newContext({ serviceWorkers, viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const errors: string[] = [];
  let loads = 0;
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('domcontentloaded', () => (loads += 1));
  const takeLoads = (): number => {
    const seen = loads;
    loads = 0;
    return seen;
  };
  return { context, page, errors, takeLoads };
}

/** Waits until a worker controls the page, then reloads so the page comes from that worker. */
async function installWorker(page: Page): Promise<void> {
  await page.goto(`${baseUrl}${EPISODE}`);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.reload();
}

const shellCaches = (page: Page): Promise<string[]> =>
  page.evaluate(async () => (await caches.keys()).filter((key) => key.includes('-shell-')));

/** Waits for the app to be running with `id` in its HTML. The Atlas pins are drawn by JS. */
async function waitForApp(page: Page, id: string): Promise<void> {
  await page.waitForSelector(`#${id}`, { state: 'attached' });
  await page.waitForSelector('#app[data-raf-samples], [class*="atlas-pin"]', { state: 'attached' });
}

describe('App updates never mix two builds', { timeout: 240_000 }, () => {
  let oldBuild = '';
  let newBuild = '';
  let legacyBuild = '';
  let brokenBuild = '';
  let partialBuild = '';
  let exportBuild = '';
  let movedBuild = '';

  before(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'df-update-'));
    const rename = (text: string): string => text.replaceAll(OLD_ID, NEW_ID);
    oldBuild = makeBuild('old', (text) => text);
    legacyBuild = makeBuild('legacy', (text, rel) => (rel === path.join('dist', 'sw.js') ? LEGACY_WORKER : text));
    partialBuild = makeBuild('partial', rename);
    fs.rmSync(path.join(partialBuild, 'dist', 'steering.js'));
    newBuild = makeBuild('new', rename);
    brokenBuild = makeBuild('broken', (text, rel) => (rel === 'index.html' ? rename(text) : text));

    // A new `?v=` makes `app.js` skip an old worker's cache while its imports still come from it.
    const bump = (text: string): string => text.replaceAll(/app\.js\?v=\d+/g, 'app.js?v=99999');
    exportBuild = makeBuild('export', (text) => bump(text).replaceAll(/\bcacheDOM\b/g, 'cacheDomRefs'));
    movedBuild = makeBuild('moved', (text) => bump(text).replaceAll('app/domCache.js', 'app/domCacheMoved.js'));
    fs.renameSync(path.join(movedBuild, 'dist', 'app', 'domCache.js'), path.join(movedBuild, MOVED_MODULE));

    front = http.createServer((req, res) => {
      // A worker's install asks with `cache: 'reload'`, which sends `no-cache`; the page does not.
      if (failMovedModuleOnce && req.url === MOVED_MODULE && req.headers['cache-control'] !== 'no-cache') {
        failMovedModuleOnce = false;
        res.writeHead(404, { 'Cache-Control': 'no-store' }).end();
      } else if (current) current.emit('request', req, res);
      else req.destroy();
    });
    await new Promise<void>((resolve) => front!.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${(front.address() as AddressInfo).port}`;
    browser = await chromium.launch();
  });

  after(async () => {
    await browser?.close();
    front?.closeAllConnections();
    front?.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('starts, settles on the new build, survives Back, and reloads offline', async () => {
    serve(oldBuild);
    const { context, page, errors } = await openSession('allow');
    try {
      await installWorker(page);
      const [oldCache] = await shellCaches(page);

      serve(newBuild);
      await page.goto(`${baseUrl}${ATLAS}`);
      await waitForApp(page, NEW_ID);
      assert.deepEqual(errors, [], 'first load after the update');
      const cachesNow = await shellCaches(page);
      assert.equal(cachesNow.length, 1, `one shell cache expected, found [${cachesNow.join(', ')}]`);
      assert.notEqual(cachesNow[0], oldCache);

      await page.goBack();
      await waitForApp(page, NEW_ID);
      assert.ok(page.url().endsWith(EPISODE));
      assert.deepEqual(errors, [], 'Back after the update');

      serve(null);
      await page.reload();
      await waitForApp(page, NEW_ID);
      assert.deepEqual(errors, [], 'offline reload');
    } finally {
      await context.close();
    }
  });

  it('keeps the old build when the new one is missing a file, then updates once it is complete', async () => {
    serve(oldBuild);
    const { context, page, errors } = await openSession('allow');
    try {
      await installWorker(page);
      const oldCaches = await shellCaches(page);

      serve(partialBuild);
      await page.goto(`${baseUrl}${ATLAS}`);
      const outcome = await page.evaluate(async () => {
        const worker = (await (await navigator.serviceWorker.ready).update()).installing;
        if (!worker) return 'no install';
        return new Promise<string>((resolve) =>
          worker.addEventListener('statechange', () => {
            if (worker.state !== 'installed') resolve(worker.state);
          })
        );
      });
      assert.equal(outcome, 'redundant', 'an incomplete build must not take over');
      await page.reload();
      await waitForApp(page, OLD_ID);
      assert.ok((await shellCaches(page)).includes(oldCaches[0]!), 'the old build stays saved');

      serve(newBuild);
      await page.reload();
      await waitForApp(page, NEW_ID);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('survives Back after an update without a Service Worker', async () => {
    serve(oldBuild);
    const { context, page, errors } = await openSession('block');
    try {
      await page.goto(`${baseUrl}${EPISODE}`);
      await waitForApp(page, OLD_ID);
      serve(newBuild);
      await page.goto(`${baseUrl}${ATLAS}`);
      await waitForApp(page, NEW_ID);
      await page.goBack();
      await waitForApp(page, NEW_ID);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('recovers with one reload when updating from a worker released before the fix', async () => {
    serve(legacyBuild);
    const { context, page, errors, takeLoads } = await openSession('allow');
    try {
      await installWorker(page);
      takeLoads();
      serve(newBuild);
      await page.goto(`${baseUrl}${ATLAS}`);
      await waitForApp(page, NEW_ID);
      await page.waitForTimeout(1500);
      assert.equal(takeLoads(), 2, 'the first load plus one recovery reload');
      assert.equal(errors.length, 1, `only the first load may fail, got ${JSON.stringify(errors)}`);
      assert.equal(await page.evaluate(() => sessionStorage.length), 0, 'a good start clears the loop guard');
      assert.ok(!(await shellCaches(page)).includes(SHELL_CACHE), 'the old shell cache is deleted');
    } finally {
      await context.close();
    }
  });

  /** Updates from the legacy worker to `build` and expects one failed load, one reload, and a good start. */
  async function assertRecoversOnce(build: string, checkFirstLoad: (errors: string[]) => void): Promise<void> {
    serve(legacyBuild);
    const { context, page, errors, takeLoads } = await openSession('allow');
    try {
      await installWorker(page);
      await waitForApp(page, OLD_ID);
      takeLoads();
      serve(build);
      await page.goto(`${baseUrl}${ATLAS}`);
      await waitForApp(page, OLD_ID);
      await page.waitForTimeout(1500);
      checkFirstLoad(errors);
      assert.equal(takeLoads(), 2, 'the first load plus one recovery reload');
      assert.equal(await page.evaluate(() => sessionStorage.length), 0, 'a good start clears the loop guard');
    } finally {
      await context.close();
    }
  }

  it('recovers with one reload when the new app.js imports a name the cached module lacks', async () => {
    await assertRecoversOnce(exportBuild, (errors) => {
      assert.equal(errors.length, 1, `only the first load may fail, got ${JSON.stringify(errors)}`);
      assert.match(errors[0]!, /cacheDomRefs/);
    });
  });

  it('recovers with one reload when a module fails to load', async () => {
    failMovedModuleOnce = true;
    try {
      await assertRecoversOnce(movedBuild, (errors) => {
        assert.equal(failMovedModuleOnce, false, 'the first load must have hit the 404');
        assert.deepEqual(errors, [], 'a failed load is not a script error');
      });
    } finally {
      failMovedModuleOnce = false;
    }
  });

  it('leaves an open chat alone when an error after a good start is followed by an update', async () => {
    serve(oldBuild);
    const { context, page, takeLoads } = await openSession('allow');
    try {
      await installWorker(page);
      await waitForApp(page, OLD_ID);
      takeLoads();
      serve(newBuild);
      await page.evaluate(async () => {
        document.getElementById('gemini-drawer')!.classList.remove('hidden');
        window.dispatchEvent(new ErrorEvent('error', { message: 'late error' }));
        const swapped = new Promise((resolve) =>
          navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true })
        );
        await (await navigator.serviceWorker.ready).update();
        await swapped;
      });
      await page.waitForTimeout(1500);
      assert.equal(takeLoads(), 0, 'no reload while the chat is open');
    } finally {
      await context.close();
    }
  });

  it('does not loop when the new build itself cannot start', async () => {
    serve(legacyBuild);
    const { context, page, errors, takeLoads } = await openSession('allow');
    try {
      await installWorker(page);
      takeLoads();
      serve(brokenBuild);
      await page.goto(`${baseUrl}${ATLAS}`);
      await page.waitForFunction(() => sessionStorage.length > 0);
      await page.waitForTimeout(3000);
      assert.equal(takeLoads(), 2, 'one recovery reload, then stop');
      assert.equal(errors.length, 2);
      // A second worker takeover must not reload again either.
      nextMtimeS += 10;
      fs.utimesSync(path.join(brokenBuild, 'index.html'), nextMtimeS, nextMtimeS);
      await page.evaluate(async () => {
        const swapped = new Promise((resolve) =>
          navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true })
        );
        await (await navigator.serviceWorker.ready).update();
        await swapped;
      });
      await page.waitForTimeout(1500);
      assert.equal(takeLoads(), 0, 'no reload after the guard is set');
    } finally {
      await context.close();
    }
  });
});
