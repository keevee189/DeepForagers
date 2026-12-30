/**
 * @fileoverview Exhaustive regression test for updating from a legacy Service Worker released before the update fix.
 * Moved out of `tests/ui/update.ui.ts` per `plans/fixes/essential-tests/DESIGN.md` §2.4.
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
import { SHELL_CACHE } from '../../../ts/pwa.js';
import { createAppServer } from '../../../ts/server.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const OLD_ID = 'quick-tour-icon';
const NEW_ID = 'quick-tour-glyph';
const EPISODE = '/?episode=brinicle&test=true';
const ATLAS = '/?atlas=california_current';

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
  takeLoads: () => number;
}

let tempDir = '';
let browser: Browser | null = null;
let front: http.Server | null = null;
let current: http.Server | null = null;
let baseUrl = '';
let nextMtimeS = Math.floor(Date.now() / 1000);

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

function serve(root: string | null): void {
  current = root ? createAppServer({ rootDir: root, apiKey: '' }) : null;
}

async function openSession(): Promise<Session> {
  assert.ok(browser);
  const context = await browser.newContext({ serviceWorkers: 'allow', viewport: { width: 1280, height: 800 } });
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

async function installWorker(page: Page): Promise<void> {
  await page.goto(`${baseUrl}${EPISODE}`);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.reload();
}

const shellCaches = (page: Page): Promise<string[]> =>
  page.evaluate(async () => (await caches.keys()).filter((key) => key.includes('-shell-')));

async function waitForApp(page: Page, id: string): Promise<void> {
  await page.waitForSelector(`#${id}`, { state: 'attached' });
  await page.waitForSelector('#app[data-raf-samples], [class*="atlas-pin"]', { state: 'attached' });
}

describe('App updates from legacy Service Worker (exhaustive)', { timeout: 120_000 }, () => {
  let legacyBuild = '';
  let newBuild = '';

  before(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'df-update-legacy-'));
    const rename = (text: string): string => text.replaceAll(OLD_ID, NEW_ID);
    legacyBuild = makeBuild('legacy', (text, rel) => (rel === path.join('dist', 'sw.js') ? LEGACY_WORKER : text));
    newBuild = makeBuild('new', rename);

    front = http.createServer((req, res) => {
      if (current) current.emit('request', req, res);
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

  it('recovers with one reload when updating from a worker released before the fix', async () => {
    serve(legacyBuild);
    const { context, page, errors, takeLoads } = await openSession();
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
});
