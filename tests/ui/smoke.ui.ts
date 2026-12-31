/**
 * @fileoverview Automated headless Chromium UI Smoke Guard for DeepForagers.
 * Runs against an ephemeral in-process `createAppServer` instance with a deterministic
 * offline Gemini stub, sweeping all Hero Divers + Rare Ocean Episodes alongside core
 * hub, interaction, accessibility, layout, and PWA Service Worker invariants.
 */

import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  chromium, type Browser, type BrowserContext, type ConsoleMessage, type Page, type Response,
} from 'playwright';
import { DIVER_SPECS } from '../../ts/divers.js';
import { EPISODE_CATALOG } from '../../ts/episodes.js';
import { SHELL_CACHE } from '../../ts/pwa.js';
import { getEpisodeQuiz } from '../../ts/quizData.js';
import { createAppServer, type InteractionStreamFn } from '../../ts/server.js';
import { assertDepthColumnEssentialContract, settled } from './depthColumnContract.js';
import { assertAtlasClusterTapContract } from './atlasClusterTapContract.js';
import { assertStoryEndEssentialContract } from './storyEndContract.js';
import { assertLiveCaptionsEssentialContract } from './liveCaptionsContract.js';
import { assertStoryPanelEssentialContract } from './storyPanelContract.js';

type SmokeTag = 'systemic' | 'crash' | 'interaction' | 'layout';

interface SmokeFailure {
  tag: SmokeTag;
  name: string;
  reason: string;
}

interface TrackedSession {
  context: BrowserContext;
  page: Page;
  assertClean: (contextLabel: string) => void;
}

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const WEIGHTS: Readonly<Record<SmokeTag, number>> = {
  systemic: 5,
  crash: 2,
  interaction: 2,
  layout: 1,
};
const CIRCUIT_BREAKER_THRESHOLD = 5;
/** Safely exceeds `ts/app.ts`'s `380 ms` `escLockUntilMs` debounce plus async popover `toggle` event delay. */
const ESC_WAIT_MS = 500;
const MOBILE_VIEWPORT = { width: 390, height: 844 } as const;
const DESKTOP_VIEWPORT = { width: 1280, height: 800 } as const;

let server: http.Server | null = null;
let browser: Browser | null = null;
let baseUrl = '';
let booted = false;

let passedCount = 0;
let failedCount = 0;
const counts: Record<SmokeTag, number> = {
  systemic: 0,
  crash: 0,
  interaction: 0,
  layout: 0,
};
const failures: SmokeFailure[] = [];

/** Formats any thrown value into a single-line human-readable failure reason. */
function formatReason(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const singleLine = raw.replace(/\s+/g, ' ').trim();
  return singleLine.length > 220 ? `${singleLine.slice(0, 217)}...` : singleLine;
}

/**
 * Executes a smoke check under its severity category, tracking counts for the
 * `UI_SMOKE_SUMMARY` JSON line and rethrowing so `node:test` exits non-zero on failure.
 */
async function runSmokeCheck(
  tag: SmokeTag,
  name: string,
  fn: () => Promise<void>
): Promise<void> {
  try {
    await fn();
    passedCount += 1;
  } catch (err) {
    failedCount += 1;
    counts[tag] += 1;
    failures.push({ tag, name, reason: formatReason(err) });
    throw err;
  }
}

/** Creates an isolated Playwright context/page with console, pageerror, and HTTP >= 400 tracking. */
async function createTrackedSession(
  viewport: { width: number; height: number } = DESKTOP_VIEWPORT,
  options?: { allowQuickTourAutoOpen?: boolean }
): Promise<TrackedSession> {
  assert.ok(browser, 'Chromium browser must be initialized');
  const context = await browser.newContext({ viewport });
  // Headless Chromium in network-isolated Linux sandboxes reports navigator.onLine=false even for localhost.
  await context.addInitScript((allowAutoOpen: boolean) => {
    Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true });
    if (!allowAutoOpen) {
      try {
        if (window.localStorage.getItem('deepforagers.quickTourSeen') === null) {
          window.localStorage.setItem('deepforagers.quickTourSeen', '1');
        }
      } catch {
        // Ignore restricted storage contexts
      }
    }
  }, options?.allowQuickTourAutoOpen === true);
  const page = await context.newPage();
  const errors: string[] = [];

  page.on('console', (msg: ConsoleMessage) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  page.on('pageerror', (err: Error) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on('response', (res: Response) => {
    if (res.status() >= 400) {
      errors.push(`HTTP ${res.status()} on ${res.url()}`);
    }
  });

  return {
    context,
    page,
    assertClean: (contextLabel: string) => {
      assert.deepEqual(
        errors,
        [],
        `${contextLabel} had runtime/network errors: ${errors.join(' | ')}`
      );
    },
  };
}

/**
 * Verifies a `<canvas>` has valid non-zero dimensions and rendered pixels with RGB variance
 * across a downsampled grid (accepting dark abyssal scenes while rejecting blank frames).
 */
async function assertNonBlankCanvas(page: Page, selector = '#ocean-canvas'): Promise<void> {
  const stats = await page.evaluate(async (sel: string) => {
    const nextFrame = (): Promise<void> =>
      new Promise((resolve) => {
        requestAnimationFrame(() => resolve());
      });
    await nextFrame();
    await nextFrame();

    const canvas = document.querySelector<HTMLCanvasElement>(sel);
    if (!canvas) {
      return { exists: false, width: 0, height: 0, hasOpaque: false, maxSpread: 0 };
    }
    const { width, height } = canvas;
    if (width <= 0 || height <= 0) {
      return { exists: true, width, height, hasOpaque: false, maxSpread: 0 };
    }

    const probe = document.createElement('canvas');
    probe.width = 24;
    probe.height = 16;
    const ctx = probe.getContext('2d');
    if (!ctx) {
      return { exists: true, width, height, hasOpaque: false, maxSpread: 0 };
    }
    ctx.drawImage(canvas, 0, 0, probe.width, probe.height);
    const data = ctx.getImageData(0, 0, probe.width, probe.height).data;

    let minR = 255;
    let maxR = 0;
    let minG = 255;
    let maxG = 0;
    let minB = 255;
    let maxB = 0;
    let hasOpaque = false;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]!;
      const g = data[i + 1]!;
      const b = data[i + 2]!;
      const a = data[i + 3]!;
      if (a > 0) hasOpaque = true;
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
      if (g < minG) minG = g;
      if (g > maxG) maxG = g;
      if (b < minB) minB = b;
      if (b > maxB) maxB = b;
    }

    const maxSpread = Math.max(maxR - minR, maxG - minG, maxB - minB);
    return { exists: true, width, height, hasOpaque, maxSpread };
  }, selector);

  assert.equal(stats.exists, true, `Canvas ${selector} should exist`);
  assert.ok(
    stats.width > 0 && stats.height > 0,
    `Canvas ${selector} must have positive dimensions, got ${stats.width}x${stats.height}`
  );
  assert.equal(stats.hasOpaque, true, `Canvas ${selector} had no opaque pixels`);
  assert.ok(
    stats.maxSpread > 4,
    `Canvas ${selector} appeared uniform/blank (RGB spread=${stats.maxSpread})`
  );
}

/** Sweeps central canvas coordinates until `#ocean-canvas` gains `.can-click`, returning that point. */
async function findClickableCanvasPoint(page: Page): Promise<{ x: number; y: number }> {
  for (let y = 140; y <= 540; y += 35) {
    for (let x = 420; x <= 860; x += 35) {
      await page.mouse.move(x, y);
      const hit = await page.evaluate(() =>
        document.getElementById('ocean-canvas')?.classList.contains('can-click') ?? false
      );
      if (hit) {
        return { x, y };
      }
    }
  }
  throw new Error('Could not locate a clickable target on #ocean-canvas');
}

/** Checks horizontal overflow and viewport containment for visible fixed chrome and horizontal-only containers. */
async function assertViewportLayout(
  page: Page,
  routeLabel: string,
  viewportName: string,
  fixedSelectors: readonly string[],
  horizontalOnlySelectors: readonly string[]
): Promise<void> {
  const report = await page.evaluate(
    ({ fixed, horiz }: { fixed: readonly string[]; horiz: readonly string[] }) => {
      const innerWidth = window.innerWidth;
      const innerHeight = window.innerHeight;
      const scrollWidth = document.documentElement.scrollWidth;
      const outOfBounds: string[] = [];

      const checkList = (sels: readonly string[], checkVertical: boolean): void => {
        for (const sel of sels) {
          const el = document.querySelector<HTMLElement>(sel);
          if (!el) continue;
          const style = window.getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
            continue;
          }
          const r = el.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) continue;
          const horizFail = r.left < -1 || r.right > innerWidth + 1;
          const vertFail = checkVertical && (r.top < -1 || r.bottom > innerHeight + 1);
          if (horizFail || vertFail) {
            outOfBounds.push(
              `${sel} rect=(${r.left.toFixed(1)},${r.top.toFixed(1)},${r.right.toFixed(1)},${r.bottom.toFixed(1)}) vs ${innerWidth}x${innerHeight}`
            );
          }
        }
      };

      checkList(fixed, true);
      checkList(horiz, false);

      return { innerWidth, scrollWidth, outOfBounds };
    },
    { fixed: [...fixedSelectors], horiz: [...horizontalOnlySelectors] }
  );

  assert.ok(
    report.scrollWidth <= report.innerWidth,
    `${routeLabel} (${viewportName}) horizontal overflow: scrollWidth=${report.scrollWidth} > innerWidth=${report.innerWidth}`
  );
  assert.deepEqual(
    report.outOfBounds,
    [],
    `${routeLabel} (${viewportName}) chrome out of bounds: ${report.outOfBounds.join('; ')}`
  );
}

describe('DeepForagers Automated UI Smoke Guard', { concurrency: 3 }, () => {
  before(async () => {
    const mockInteractionStream: InteractionStreamFn = async function* () {
      yield { type: 'delta', text: 'Smoke test offline Gemini reply.' };
      yield { type: 'done', interactionId: 'smoke-test-1' };
    };

    server = createAppServer({
      rootDir: REPO_ROOT,
      createInteractionStream: mockInteractionStream,
    });
    await new Promise<void>((resolve) => {
      server!.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;
    browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
    booted = true;
  });

  after(async () => {
    try {
      if (browser) {
        await browser.close();
        browser = null;
      }
    } finally {
      if (server) {
        server.closeAllConnections?.();
        await new Promise<void>((resolve) => {
          server!.close(() => resolve());
        });
        server = null;
      }
    }

    if (booted) {
      for (const f of failures) {
        console.error(`FAIL [${f.tag}] ${f.name}: ${f.reason}`);
      }
      const score =
        counts.systemic * WEIGHTS.systemic +
        counts.crash * WEIGHTS.crash +
        counts.interaction * WEIGHTS.interaction +
        counts.layout * WEIGHTS.layout;
      const summary = {
        passed: passedCount,
        failed: failedCount,
        counts,
        score,
        threshold: CIRCUIT_BREAKER_THRESHOLD,
        tripped: score >= CIRCUIT_BREAKER_THRESHOLD,
      };
      console.log(`UI_SMOKE_SUMMARY=${JSON.stringify(summary)}`);
    }
  });

  it('[systemic] app boot, landing Atlas/list hubs, Story Archive, and global shortcuts', async () => {
    await runSmokeCheck('systemic', 'boot-hubs-and-shortcuts', async () => {
      const session = await createTrackedSession(DESKTOP_VIEWPORT);
      try {
        const { page } = session;
        await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
        await page.locator('#welcome-overlay').waitFor({ state: 'visible' });
        await page.waitForFunction(() => {
          const c = document.querySelector<HTMLCanvasElement>('#atlas-canvas');
          const markers = document.querySelectorAll('.atlas-cluster, .atlas-pin').length;
          return Boolean(c && c.width > 0 && c.height > 0 && markers > 0);
        });
        await assertNonBlankCanvas(page, '#atlas-canvas');

        await page.locator('#btn-view-list').click();
        await page.waitForFunction(() => {
          const list = document.getElementById('atlas-list-view');
          return Boolean(list && !list.classList.contains('hidden') && list.children.length > 0);
        });
        await page.locator('#btn-view-atlas').click();
        await page.waitForFunction(() =>
          document.getElementById('atlas-list-view')?.classList.contains('hidden') ?? false
        );

        await page.goto(`${baseUrl}/?episode=brinicle`, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() =>
          document.getElementById('welcome-overlay')?.classList.contains('hidden') ?? false
        );
        await page.waitForFunction(() => {
          const btn = document.getElementById('btn-story-archive') as HTMLButtonElement | null;
          return Boolean(btn && !btn.disabled);
        });
        await page.locator('#btn-story-archive').click();
        await page.waitForFunction(() => {
          const drawer = document.getElementById('gemini-drawer');
          return Boolean(
            drawer &&
              !drawer.classList.contains('hidden') &&
              drawer.classList.contains('is-story-log')
          );
        });
        await page.keyboard.press('Escape');
        await page.waitForFunction(() =>
          document.getElementById('gemini-drawer')?.classList.contains('hidden') ?? false
        );

        await page.route('**/api/health', (route) =>
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ ok: true, geminiEnabled: true, model: 'gemini-4-hydrogen' }),
          })
        );
        await Promise.all([
        page.waitForResponse('**/api/health'),
        page.goto(`${baseUrl}/?diver=whale`, { waitUntil: 'domcontentloaded' }),
      ]);
        await page.waitForFunction(() =>
          document.getElementById('welcome-overlay')?.classList.contains('hidden') ?? false
        );
        await page.waitForFunction(() => {
          const btn = document.getElementById('btn-story-archive') as HTMLButtonElement | null;
          return Boolean(btn && !btn.disabled);
        });

        for (const step of ['1', '2', '3', '4'] as const) {
          await page.keyboard.press(step);
          const expectedStep = String(Number(step) - 1);
          await page.waitForFunction((exp: string) => {
            const active = document.querySelector('#chapter-circle') as HTMLElement | null;
            return active?.dataset.activeStep === exp;
          }, expectedStep);
        }

        const initialXray = await page.locator('#btn-xray').getAttribute('aria-pressed');
        await page.keyboard.press('x');
        const toggledXray = await page.locator('#btn-xray').getAttribute('aria-pressed');
        assert.notEqual(toggledXray, initialXray, 'X shortcut should toggle X-Ray state');
        await page.keyboard.press('x');
        assert.equal(await page.locator('#btn-xray').getAttribute('aria-pressed'), initialXray);

        await page.keyboard.press('k');
        await page.waitForFunction(() =>
          !(document.getElementById('gemini-drawer')?.classList.contains('hidden') ?? true)
        );
        // Meet Kame card opens from header trigger, Esc closes card first and restores focus
        await page.click('#btn-meet-kame');
        await page.waitForFunction(() =>
          !(document.getElementById('meet-kame-card')?.classList.contains('hidden') ?? true)
        );
        assert.equal(await page.locator('#btn-meet-kame').getAttribute('aria-expanded'), 'true');
        await page.keyboard.press('Escape');
        await page.waitForFunction(() =>
          (document.getElementById('meet-kame-card')?.classList.contains('hidden') ?? false) &&
          !(document.getElementById('gemini-drawer')?.classList.contains('hidden') ?? true) &&
          document.activeElement?.id === 'btn-meet-kame'
        );
        // Wait out the 380ms Esc debounce before closing the drawer
        await page.waitForTimeout(420);
        await page.keyboard.press('Escape');
        await page.waitForFunction(() =>
          document.getElementById('gemini-drawer')?.classList.contains('hidden') ?? false
        );

        session.assertClean('[systemic] hub & shortcuts');
      } finally {
        await session.context.close();
      }
    });
  });

  describe('[crash] Full 32-experience sweep', { concurrency: 4 }, () => {
    const targets: Array<{ kind: 'diver' | 'episode'; id: string; query: string }> = [
      ...Object.keys(DIVER_SPECS).map((id) => ({
        kind: 'diver' as const,
        id,
        query: `/?diver=${id}`,
      })),
      ...Object.keys(EPISODE_CATALOG).map((id) => ({
        kind: 'episode' as const,
        id,
        query: `/?episode=${id}`,
      })),
    ];

    for (const target of targets) {
      it(`[crash] ${target.kind}:${target.id} loads cleanly with non-blank canvas`, async () => {
        await runSmokeCheck('crash', `${target.kind}:${target.id}`, async () => {
          const session = await createTrackedSession(DESKTOP_VIEWPORT);
          try {
            const { page } = session;
            await page.goto(`${baseUrl}${target.query}`, { waitUntil: 'domcontentloaded' });
            await page.waitForFunction(() =>
              document.getElementById('welcome-overlay')?.classList.contains('hidden') ?? false
            );
            await page.waitForTimeout(150);
            await assertNonBlankCanvas(page, '#ocean-canvas');
            session.assertClean(`${target.kind}:${target.id}`);
          } finally {
            await session.context.close();
          }
        });
      });
    }
  });

  it('[interaction] overlay mutual exclusion and stacked Esc unwinding', async () => {
    await runSmokeCheck('interaction', 'overlay-stacking-and-esc', async () => {
      const session = await createTrackedSession(DESKTOP_VIEWPORT);
      try {
        const { page } = session;
        await page.route('**/api/health', (route) =>
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ ok: true, geminiEnabled: true, model: 'gemini-4-hydrogen' }),
          })
        );
        await Promise.all([
        page.waitForResponse('**/api/health'),
        page.goto(`${baseUrl}/?diver=whale`, { waitUntil: 'domcontentloaded' }),
      ]);
        await page.waitForFunction(() => {
          const welcome = document.getElementById('welcome-overlay');
          const btn = document.getElementById('btn-story-archive') as HTMLButtonElement | null;
          return Boolean(
            welcome?.classList.contains('hidden') && btn && !btn.disabled
          );
        });

        // Mutual exclusion: ? blocks G
        await page.keyboard.press('?');
        await page.waitForFunction(() =>
          document.getElementById('shortcuts-popover')?.matches(':popover-open') ?? false
        );
        await page.keyboard.press('k');
        assert.equal(
          await page.evaluate(() =>
            document.getElementById('gemini-drawer')?.classList.contains('hidden') ?? false
          ),
          true,
          'G should stay blocked while Shortcuts popover is open'
        );
        await page.keyboard.press('Escape');
        await page.waitForFunction(() =>
          !(document.getElementById('shortcuts-popover')?.matches(':popover-open') ?? true)
        );
        await page.waitForTimeout(ESC_WAIT_MS);

        // Mutual exclusion: F blocks G
        await page.keyboard.press('f');
        await page.waitForFunction(() =>
          !(document.getElementById('guide-overlay')?.classList.contains('hidden') ?? true)
        );
        await page.keyboard.press('k');
        assert.equal(
          await page.evaluate(() =>
            document.getElementById('gemini-drawer')?.classList.contains('hidden') ?? false
          ),
          true,
          'G should stay blocked while Field Guide is open'
        );
        await page.click('#btn-close-guide');
        await page.waitForFunction(() =>
          document.getElementById('guide-overlay')?.classList.contains('hidden') ?? false
        );

        // Chat blocks ? and F while open
        await page.keyboard.press('k');
        await page.waitForFunction(() =>
          !(document.getElementById('gemini-drawer')?.classList.contains('hidden') ?? true)
        );
        await page.keyboard.press('?');
        assert.equal(
          await page.evaluate(() =>
            document.getElementById('shortcuts-popover')?.matches(':popover-open') ?? false
          ),
          false,
          '? should stay blocked while Kame chat is open'
        );
        await page.keyboard.press('f');
        assert.equal(
          await page.evaluate(() =>
            document.getElementById('guide-overlay')?.classList.contains('hidden') ?? false
          ),
          true,
          'F should stay blocked while Kame chat is open'
        );
        await page.keyboard.press('Escape');
        await page.waitForFunction(() =>
          document.getElementById('gemini-drawer')?.classList.contains('hidden') ?? false
        );

        session.assertClean('[interaction] overlay stacking');
      } finally {
        await session.context.close();
      }
    });
  });

  it('[interaction] fact-card dialog opens with internal focus and exits cleanly on Esc', async () => {
    await runSmokeCheck('interaction', 'fact-card-dialog-focus', async () => {
      const session = await createTrackedSession(DESKTOP_VIEWPORT);
      try {
        const { page } = session;
        await page.route('**/api/health', (route) =>
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ ok: true, geminiEnabled: true, model: 'gemini-4-hydrogen' }),
          })
        );
        await Promise.all([
        page.waitForResponse('**/api/health'),
        page.goto(`${baseUrl}/?diver=whale`, { waitUntil: 'domcontentloaded' }),
      ]);
        await page.waitForFunction(() =>
          document.getElementById('welcome-overlay')?.classList.contains('hidden') ?? false
        );
        await assertNonBlankCanvas(page, '#ocean-canvas');

        const pt = await findClickableCanvasPoint(page);
        await page.mouse.click(pt.x, pt.y);

        await page.waitForFunction(() => {
          const popup = document.getElementById('fact-popup');
          return Boolean(popup && !popup.classList.contains('hidden'));
        });
        const focusInside = await page.evaluate(() => {
          const popup = document.getElementById('fact-popup');
          const role = popup?.getAttribute('role');
          return {
            role,
            inside: Boolean(popup && document.activeElement && popup.contains(document.activeElement)),
          };
        });
        assert.equal(focusInside.role, 'dialog');
        assert.equal(focusInside.inside, true, 'Opening Fact Card should move focus inside the dialog');

        await page.waitForTimeout(ESC_WAIT_MS);
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => {
          const popup = document.getElementById('fact-popup');
          return Boolean(
            popup &&
              popup.classList.contains('hidden') &&
              (!document.activeElement || !popup.contains(document.activeElement))
          );
        });

        session.assertClean('[interaction] fact card');
      } finally {
        await session.context.close();
      }
    });
  });

  async function startKameDive(page: Page, flags: { online?: boolean; hudOff?: boolean } = {}): Promise<void> {
    await page.route('**/api/health', (route) =>
      route.fulfill({ json: { ok: true, geminiEnabled: flags.online === true } }));
    const health = page.waitForResponse('**/api/health');
    await page.goto(`${baseUrl}/?diver=whale&audio=0&commentary=0${flags.hudOff ? '&hud=0' : ''}`);
    await health;
    await page.locator('#welcome-overlay').waitFor({ state: 'hidden' });
    if (!flags.hudOff) await page.locator('#btn-play-pause').waitFor({ state: 'visible' });
  }

  async function inviteKame(page: Page): Promise<void> {
    await page.keyboard.press('r');
    await page.locator('#kame-challenge-coin').waitFor({ state: 'visible' });
  }

  async function twoKameChallenges(page: Page): Promise<void> {
    await startKameDive(page);
    await inviteKame(page);
    await page.locator('.kame-coin-button').click();
    const invite = page.locator('#kame-challenge-card');
    assert.match(await invite.innerText(), /Open the Dive Story Log/);
    await invite.getByRole('button', { name: 'Accept' }).click();
    await page.locator('#btn-xray').click();
    const pt = await findClickableCanvasPoint(page);
    await page.mouse.click(pt.x, pt.y);
    await page.locator('#fact-popup').waitFor({ state: 'visible' });
    await page.locator('#btn-close-fact').click();
    await page.getByRole('button', { name: 'Kame Challenges, 2 of 3 complete' }).waitFor();
  }

  it('[interaction] Kame Challenges stays off after reload', async () => {
    await runSmokeCheck('interaction', 'kame-challenges-setting', async () => {
      const session = await createTrackedSession();
      try {
        const { page } = session;
        await startKameDive(page);
        await page.keyboard.press(',');
        const setting = page.getByRole('switch', { name: 'Kame Challenges' });
        await setting.click();
        assert.equal(await setting.getAttribute('aria-checked'), 'false');
        await page.locator('#btn-close-settings').click();
        await page.keyboard.press('r');
        assert.equal(await page.locator('#kame-challenge-coin').isVisible(), false);
        await page.reload();
        await page.locator('#btn-play-pause').waitFor({ state: 'visible' });
        await page.keyboard.press(',');
        await setting.waitFor();
        assert.equal(await setting.getAttribute('aria-checked'), 'false');
        await page.locator('#btn-close-settings').click();
        await page.keyboard.press('r');
        assert.equal(await page.locator('#kame-challenge-coin').isVisible(), false);
        session.assertClean('Kame Challenges setting');
      } finally {
        await session.context.close();
      }
    });
  });

  it('[interaction] Kame Challenges pauses only when opening the invitation', async () => {
    await runSmokeCheck('interaction', 'kame-challenges-playback', async () => {
      const ignored = await createTrackedSession();
      const opened = await createTrackedSession();
      try {
        const assertPaused = async (page: Page, paused: boolean): Promise<void> => {
          await page.getByRole('button', { name: paused ? 'Play simulation' : 'Pause simulation' }).waitFor();
        };
        await startKameDive(ignored.page);
        await inviteKame(ignored.page);
        await assertPaused(ignored.page, false);
        await ignored.page.locator('#kame-challenge-coin').waitFor({ state: 'hidden', timeout: 14_000 });
        await assertPaused(ignored.page, false);
        await ignored.page.keyboard.press('r');
        assert.equal(await ignored.page.locator('#kame-challenge-coin').isVisible(), false);
        await startKameDive(opened.page, { online: true, hudOff: true });
        await opened.page.keyboard.press('r');
        assert.equal(await opened.page.locator('#kame-challenge-coin').isVisible(), false);
        await opened.page.keyboard.press('h');
        await inviteKame(opened.page);
        await opened.page.locator('.kame-coin-button').click();
        const card = opened.page.locator('#kame-challenge-card');
        assert.equal(await card.isVisible(), true);
        assert.match(await card.innerText(), /Ask Kame 1 question/);
        assert.equal(await opened.page.locator('#btn-play-pause').getAttribute('aria-label'), 'Play simulation');
        await opened.page.keyboard.press('Escape');
        await opened.page.locator('#kame-challenge-card').waitFor({ state: 'hidden' });
        await assertPaused(opened.page, false);
        ignored.assertClean('Kame Challenges ignored invitation');
        opened.assertClean('Kame Challenges opened invitation');
      } finally {
        await ignored.context.close();
        await opened.context.close();
      }
    });
  });

  it('[interaction] Kame Challenges restores two completed items from Passport after reload', async () => {
    await runSmokeCheck('interaction', 'kame-challenges-persistence', async () => {
      const session = await createTrackedSession();
      try {
        const { page } = session;
        await twoKameChallenges(page);
        await page.reload();
        await page.locator('#btn-play-pause').waitFor({ state: 'visible' });
        await page.keyboard.press('p');
        await page.getByRole('tab', { name: 'Challenges (0)', exact: true }).click();
        const card = page.locator('.passport-challenge-card');
        assert.match(await card.innerText(), /2\/3 complete/);
        await card.getByRole('button', { name: 'Resume' }).click();
        await page.getByRole('button', { name: 'Kame Challenges, 2 of 3 complete' }).click();
        const status = page.locator('#kame-challenge-status-card');
        assert.equal(await status.locator('li.is-done').count(), 2);
        await status.getByRole('button', { name: 'Close' }).click();
        await inviteKame(page);
        await page.getByRole('button', { name: 'See Kame’s challenges' }).waitFor();
        session.assertClean('Kame Challenges partial progress');
      } finally {
        await session.context.close();
      }
    });
  });

  it('[interaction] Kame Challenges adds a micro-stamp to Passport on the third action', async () => {
    await runSmokeCheck('interaction', 'kame-challenges-stamp', async () => {
      const session = await createTrackedSession();
      try {
        const { page } = session;
        await twoKameChallenges(page);
        await page.locator('#btn-story-archive').click();
        await page.getByText('Kame Challenge Complete! Micro-stamp added to your Passport.').waitFor();
        await page.locator('#btn-close-gemini').click();
        await page.keyboard.press('p');
        await page.getByRole('tab', { name: 'Challenges (1)', exact: true }).click();
        const card = page.locator('.passport-challenge-card');
        assert.equal(await card.locator('li.is-done').count(), 3);
        await card.getByAltText('Certified by Kame').waitFor();
        session.assertClean('Kame Challenges earned micro-stamp');
      } finally {
        await session.context.close();
      }
    });
  });

  it('[layout] Kame Challenges clears the HUD on desktop, tablet and portrait and landscape phones', async () => {
    await runSmokeCheck('layout', 'kame-challenges-dock', async () => {
      const session = await createTrackedSession();
      try {
        const { page } = session;
        await startKameDive(page);
        await inviteKame(page);
        for (const state of ['invite', 'accepted']) {
          await page.locator('.kame-coin-dismiss').waitFor({ state: state === 'invite' ? 'visible' : 'hidden' });
          for (const [width, height] of [[1280, 720], [1280, 800], [834, 1194], [390, 844], [844, 390]]) {
            await page.setViewportSize({ width, height });
            await page.evaluate(() => new Promise<void>((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
            const result = await page.evaluate(() => {
              const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
              const coin = rect('#kame-challenge-coin');
              const button = rect('.kame-coin-button');
              const zone = rect('#zone-pill');
              const telemetry = rect('#mobile-telemetry-bar');
              const topBar = rect('.top-bar');
              const overlaps = Array.from(document.querySelectorAll(
                '.brand-cluster, #zone-pill, .controls, #mobile-telemetry-bar, .hud-left > *, .hud-right > *, .story-card, #fact-popup, #chapter-circle, #btn-story-archive',
              )).filter((el) => {
                const other = el.getBoundingClientRect();
                return getComputedStyle(el).visibility !== 'hidden' && other.width > 0 && other.height > 0 && other.top < coin.bottom && other.bottom > coin.top &&
                  other.left < coin.right && other.right > coin.left;
              }).map((el) => el.id || el.className);
              return {
                overlaps, width: button.width, height: button.height,
                centeredBelow: Math.abs((button.left + button.right) / 2 - innerWidth / 2) <= 1 &&
                  coin.top >= Math.max(telemetry.bottom, topBar.bottom),
                phone: zone.height === 0,
              };
            });
            assert.deepEqual(result.overlaps, [], `${width}×${height}`);
            assert.ok(result.width >= 44 && result.height >= 44);
            if (result.phone) assert.ok(result.centeredBelow, `${width}×${height} phone placement`);
          }
          if (state === 'invite') {
            await page.locator('.kame-coin-button').click();
            await page.getByRole('button', { name: 'Accept' }).click();
          }
        }
        for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) {
          const manta = await createTrackedSession(viewport);
          try {
            await manta.page.goto(`${baseUrl}/?episode=manta_ricochet&audio=0&commentary=0`);
            await manta.page.locator('#btn-play-pause').waitFor();
            await inviteKame(manta.page);
            await manta.page.locator('#btn-scene-card').waitFor();
            const dismiss = manta.page.locator('.kame-coin-dismiss');
            const card = manta.page.locator('#btn-scene-card');
            const coin = manta.page.locator('.kame-coin-button');
            const [dismissBox, cardBox, coinBox] = await Promise.all([
              dismiss.boundingBox(), card.boundingBox(), coin.boundingBox(),
            ]);
            assert.ok(dismissBox && cardBox && coinBox);
            assert.ok(dismissBox.x + dismissBox.width <= cardBox.x);
            assert.ok(dismissBox.x < coinBox.x);
            assert.ok(Math.abs(coinBox.x + coinBox.width / 2 - viewport.width / 2) <= 1);
            assert.ok(dismissBox.width >= 44 && dismissBox.height >= 44);
            await dismiss.click();
            await manta.page.locator('#kame-challenge-coin').waitFor({ state: 'hidden' });
            manta.assertClean('Manta Ray phone invitation clearance');
          } finally {
            await manta.context.close();
          }
        }
        session.assertClean('Kame Challenges coin layout');
      } finally {
        await session.context.close();
      }
    });
  });

  it('[interaction] Atlas cluster zoom and pin click launches matching experience', async () => {
    await runSmokeCheck('interaction', 'atlas-pin-launch', async () => {
      const session = await createTrackedSession(DESKTOP_VIEWPORT);
      try {
        const { page } = session;
        await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() =>
          document.querySelectorAll('.atlas-cluster, .atlas-pin').length > 0
        );

        const pinCount = await page.locator('.atlas-pin').count();
        if (pinCount === 0) {
          await page.locator('.atlas-cluster').first().click();
          await page.waitForFunction(() => document.querySelectorAll('.atlas-pin').length > 0);
        }

        const firstPin = page.locator('.atlas-pin').first();
        const pinId = await firstPin.getAttribute('data-pin-id');
        assert.ok(pinId && pinId.length > 0, 'Atlas pin should carry data-pin-id');

        await firstPin.click();
        await page.waitForFunction(() =>
          document.getElementById('welcome-overlay')?.classList.contains('hidden') ?? false
        );
        const expectedQuery = pinId.replace(':', '=');
        const search = await page.evaluate(() => window.location.search);
        assert.ok(
          search.includes(expectedQuery),
          `Expected URL query to contain "${expectedQuery}" for Atlas pin "${pinId}", got "${search}"`
        );

        session.assertClean('[interaction] atlas pin launch');
      } finally {
        await session.context.close();
      }
    });
  });

  it('[interaction] Ocean Reel enter and Esc exit', async () => {
    await runSmokeCheck('interaction', 'ocean-reel-enter-and-exit', async () => {
      const session = await createTrackedSession(DESKTOP_VIEWPORT);
      try {
        const { page } = session;
        await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
        await page.locator('#btn-screensaver').waitFor({ state: 'visible' });
        await page.locator('#btn-screensaver').click();

        await page.waitForFunction(() => {
          const welcomeHidden =
            document.getElementById('welcome-overlay')?.classList.contains('hidden') ?? false;
          const title = document.getElementById('screensaver-editorial-title')?.textContent?.trim() ?? '';
          return welcomeHidden && title.length > 0 && title !== 'Ocean Reel';
        });
        assert.equal(await page.locator('#btn-screensaver-dismiss').isVisible(), true, 'dismiss button visible');
        await assertNonBlankCanvas(page, '#ocean-canvas');

        await page.locator('#btn-screensaver-dismiss').click();
        await page.waitForFunction(() =>
          !(document.getElementById('welcome-overlay')?.classList.contains('hidden') ?? true)
        );

        session.assertClean('[interaction] ocean reel essential');
      } finally {
        await session.context.close();
      }
    });
  });

  it('[interaction] deep links, invalid param fallback, and Back/Forward history state', async () => {
    await runSmokeCheck('interaction', 'deep-links-and-history', async () => {
      const session = await createTrackedSession(DESKTOP_VIEWPORT);
      try {
        const { page } = session;

        await page.goto(`${baseUrl}/?diver=narwhal&chapter=2&xray=0`, {
          waitUntil: 'domcontentloaded',
        });
        await page.waitForFunction(() =>
          document.getElementById('welcome-overlay')?.classList.contains('hidden') ?? false
        );
        const diverState = await page.evaluate(() => ({
          name: document.getElementById('brand-title')?.textContent ?? '',
          xrayPressed: document.getElementById('btn-xray')?.getAttribute('aria-pressed'),
          activeStep: (
            document.querySelector('#chapter-circle') as HTMLElement | null
          )?.dataset.activeStep,
        }));
        assert.match(diverState.name, /Narwhal/i);
        assert.equal(diverState.xrayPressed, 'false');
        assert.equal(diverState.activeStep, '1');

        await page.goto(`${baseUrl}/?episode=brinicle&chapter=3`, {
          waitUntil: 'domcontentloaded',
        });
        await page.waitForFunction(() => {
          const welcomeHidden =
            document.getElementById('welcome-overlay')?.classList.contains('hidden') ?? false;
          const active = document.querySelector('#chapter-circle') as HTMLElement | null;
          return welcomeHidden && active?.dataset.activeStep === '2';
        });

        await page.goto(`${baseUrl}/?episode=invalid_nonexistent_id`, {
          waitUntil: 'domcontentloaded',
        });
        await page.locator('#welcome-overlay').waitFor({ state: 'visible' });

        // SPA launch -> Back to Atlas -> Back restores experience -> Forward restores Atlas
        await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
        await page.locator('#btn-view-list').click();
        await page.locator('#atlas-list-view .exp-card').first().click();
        await page.waitForFunction(() =>
          document.getElementById('welcome-overlay')?.classList.contains('hidden') ?? false
        );
        const launchedSearch = await page.evaluate(() => window.location.search);
        assert.ok(
          launchedSearch.includes('diver=') || launchedSearch.includes('episode='),
          `Expected experience query param after list card launch, got "${launchedSearch}"`
        );

        await page.locator('#btn-brand').click();
        await page.locator('#welcome-overlay').waitFor({ state: 'visible' });

        await page.goBack();
        await page.waitForFunction(
          (expected: string) =>
            (document.getElementById('welcome-overlay')?.classList.contains('hidden') ?? false) &&
            window.location.search === expected,
          launchedSearch
        );

        await page.goForward();
        await page.locator('#welcome-overlay').waitFor({ state: 'visible' });

        session.assertClean('[interaction] deep links & history');
      } finally {
        await session.context.close();
      }
    });
  });

  it('[layout] zero horizontal overflow and visible chrome within bounds at 1280x800 and 390x844', async () => {
    await runSmokeCheck('layout', 'viewport-bounds-and-overflow', async () => {
      const fixedChromeSelectors = [
        '.top-bar',
        '#story-card',
        '#mobile-telemetry-bar',
        '.hud-left',
        '.hud-right',
      ] as const;
      const horizontalScrollSelectors = ['.atlas-shell'] as const;

      const viewports = [
        { name: 'desktop', size: DESKTOP_VIEWPORT },
        { name: 'mobile', size: MOBILE_VIEWPORT },
      ] as const;
      const routes = [
        { name: 'landing', query: '/' },
        { name: 'diver:whale', query: '/?diver=whale' },
        { name: 'episode:cuttlefish_hypnosis', query: '/?episode=cuttlefish_hypnosis&chapter=2&xray=1' },
      ] as const;

      for (const vp of viewports) {
        const session = await createTrackedSession(vp.size);
        try {
          const { page } = session;
          for (const route of routes) {
            await page.goto(`${baseUrl}${route.query}`, { waitUntil: 'domcontentloaded' });
            if (route.query === '/') {
              await page.locator('#welcome-overlay').waitFor({ state: 'visible' });
            } else {
              await page.waitForFunction(() =>
                document.getElementById('welcome-overlay')?.classList.contains('hidden') ?? false
              );
            }
            await page.waitForTimeout(180);
            await assertViewportLayout(
              page,
              route.name,
              vp.name,
              fixedChromeSelectors,
              horizontalScrollSelectors
            );
          }
          session.assertClean(`[layout] ${vp.name}`);
        } finally {
          await session.context.close();
        }
      }
    });
  });

  it('[layout] Service Worker registers and caches expected SHELL_CACHE', async () => {
    await runSmokeCheck('layout', 'service-worker-shell-cache', async () => {
      const session = await createTrackedSession(DESKTOP_VIEWPORT);
      try {
        const { page } = session;
        await page.goto(`${baseUrl}/`, { waitUntil: 'load' });
        await page.waitForFunction(async () => {
          if (!('serviceWorker' in navigator)) return false;
          const reg = await navigator.serviceWorker.ready;
          return Boolean(reg.active);
        });
        const cacheKeys = await page.evaluate(async () => caches.keys());
        assert.ok(
          cacheKeys.some((key) => key.startsWith(SHELL_CACHE)),
          `Expected CacheStorage to include "${SHELL_CACHE}", found [${cacheKeys.join(', ')}]`
        );
        session.assertClean('[layout] service worker');
      } finally {
        await session.context.close();
      }
    });
  });

  it('persists Kame chat history per experience across reload, supports delete/Start over, fits footnote on one line, and survives blocked storage', async () => {
    const session = await createTrackedSession(DESKTOP_VIEWPORT);
    try {
      const { page } = session;
      let chatCalls = 0;

      await page.route('**/api/health', (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, geminiEnabled: true, model: 'gemini-4-hydrogen' }),
        })
      );

      await page.route('**/api/chat', (route) => {
        chatCalls++;
        const sse =
          `event: delta\ndata: ${JSON.stringify({ text: `Saved answer #${chatCalls}` })}\n\n` +
          `event: done\ndata: ${JSON.stringify({ interactionId: `int-${chatCalls}` })}\n\n`;
        return route.fulfill({
          status: 200,
          contentType: 'text/event-stream; charset=utf-8',
          body: sse,
        });
      });

      await page.goto(`${baseUrl}/?diver=whale`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => document.getElementById('welcome-overlay')?.classList.contains('hidden'));

      // Open Story Log / Kame drawer and ask a question
      await page.waitForFunction(() => {
        const btn = document.getElementById('btn-story-archive') as HTMLButtonElement | null;
        return Boolean(btn && !btn.disabled && !btn.classList.contains('is-offline'));
      });
      await page.click('#btn-story-archive');
      await page.waitForFunction(() => !document.getElementById('gemini-drawer')?.classList.contains('hidden'));

      await page.fill('#gemini-chat-input', 'How deep do sperm whales dive?');
      await page.click('#btn-gemini-send');
      await page.waitForFunction(() => {
        const card = document.querySelector('.gemini-qa-card[data-turn-id]');
        return Boolean(card && card.textContent?.includes('Saved answer #1'));
      });
      await page.waitForTimeout(150);

      // Reload page and verify history is restored
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => {
        const btn = document.getElementById('btn-story-archive') as HTMLButtonElement | null;
        return Boolean(btn && !btn.disabled && !btn.classList.contains('is-offline'));
      });
      await page.click('#btn-story-archive');
      await page.waitForFunction(() => {
        const card = document.querySelector('.gemini-qa-card[data-turn-id]');
        return Boolean(card && card.textContent?.includes('Saved answer #1'));
      });
      await page.waitForTimeout(150);

      const restoredText = await page.textContent('.gemini-qa-card[data-turn-id]');
      assert.ok(restoredText?.includes('How deep do sperm whales dive?'));
      assert.ok(restoredText?.includes('Saved answer #1'));

      // Verify footnote fits on one line without clipping across viewports
      for (const vp of [
        { width: 1280, height: 800 },
        { width: 390, height: 844 },
        { width: 360, height: 740 },
        { width: 740, height: 360 },
      ]) {
        await page.setViewportSize(vp);
        await settled(page);
        const fnCheck = await page.evaluate(() => {
          const fn = document.getElementById('gemini-history-footnote');
          if (!fn) return { ok: false, reason: 'missing footnote' };
          const style = getComputedStyle(fn);
          return {
            ok: fn.scrollWidth <= fn.clientWidth + 1 && style.whiteSpace === 'nowrap',
            scrollWidth: fn.scrollWidth,
            clientWidth: fn.clientWidth,
            text: fn.textContent,
          };
        });
        assert.equal(fnCheck.ok, true, `Footnote check failed at ${vp.width}x${vp.height}: ${JSON.stringify(fnCheck)}`);
      }
      await page.setViewportSize({ width: 1280, height: 800 });

      // Delete pair via trash button
      await page.click('.gemini-qa-action-btn[data-action="delete"]');
      await page.waitForFunction(() => document.querySelectorAll('.gemini-qa-card[data-turn-id]').length === 0);

      // Ask again, then Start over with inline confirm
      await page.fill('#gemini-chat-input', 'Second question');
      await page.click('#btn-gemini-send');
      await page.waitForFunction(() => {
        const card = document.querySelector('.gemini-qa-card[data-turn-id]');
        return Boolean(card && card.textContent?.includes('Saved answer #2'));
      });
      await page.waitForTimeout(150);
      await page.click('#btn-gemini-start-over');
      await page.waitForFunction(() => !document.getElementById('gemini-start-over-confirm')?.classList.contains('hidden'));
      await page.click('#btn-confirm-start-over');
      await page.waitForFunction(() => document.querySelectorAll('.gemini-qa-card[data-turn-id]').length === 0);
    } finally {
      await session.context.close();
    }

    // Blocked indexedDB: chat still works via in-memory fallback
    assert.ok(browser, 'Playwright browser should be launched');
    const blockedContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await blockedContext.addInitScript(() => {
      Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true });
    });
    try {
      const page = await blockedContext.newPage();
      await page.addInitScript(() => {
        Object.defineProperty(window, 'indexedDB', {
          get() {
            throw new DOMException('Blocked', 'SecurityError');
          },
        });
      });
      await page.route('**/api/health', (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, geminiEnabled: true, model: 'gemini-4-hydrogen' }),
        })
      );
      await page.route('**/api/chat', (route) =>
        route.fulfill({
          status: 200,
          contentType: 'text/event-stream; charset=utf-8',
          body: `event: delta\ndata: ${JSON.stringify({ text: 'Fallback answer' })}\n\nevent: done\ndata: {}\n\n`,
        })
      );
      await page.goto(`${baseUrl}/?diver=whale`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => {
        const btn = document.getElementById('btn-story-archive') as HTMLButtonElement | null;
        return Boolean(btn && !btn.disabled && !btn.classList.contains('is-offline'));
      });
      await page.click('#btn-story-archive');
      await page.fill('#gemini-chat-input', 'Blocked storage test');
      await page.click('#btn-gemini-send');
      await page.waitForFunction(() => {
        const card = document.querySelector('.gemini-qa-card[data-turn-id]');
        return Boolean(card && card.textContent?.includes('Fallback answer'));
      });
      await page.waitForTimeout(150);
      const bodyText = await page.textContent('.gemini-qa-card[data-turn-id]');
      assert.ok(bodyText?.includes('Fallback answer'));
    } finally {
      await blockedContext.close();
    }
  });

  it('Ocean Field Passport & Explorer Menu: far-right menu, empty sample stamp, Esc hierarchy, and earned pagination', async () => {
    assert.ok(browser, 'Playwright browser should be launched');
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    try {
      const page = await context.newPage();
      await page.goto(`${baseUrl}/?diver=penguin&test=true`, { waitUntil: 'domcontentloaded' });
      // 1. Far-right Explorer menu sits right of X-Ray and opens Field Guide, Passport & Settings
      const orderOk = await page.evaluate(() => {
        const xray = document.getElementById('btn-xray');
        const explorer = document.getElementById('btn-explorer-menu');
        if (!xray || !explorer) return false;
        return xray.getBoundingClientRect().left < explorer.getBoundingClientRect().left;
      });
      assert.equal(orderOk, true, '#btn-explorer-menu should be far-right after #btn-xray');

      await page.click('#btn-explorer-menu');
      await page.waitForSelector('#explorer-menu-popover:not(.hidden)');
      assert.equal(await page.isVisible('#btn-settings'), true, 'Settings should live inside Explorer menu');
      await page.click('#btn-top-passport');
      await page.waitForSelector('#passport-modal:not(.hidden)');
      const sampleVisible = await page.isVisible('.passport-sample-stamp');
      assert.equal(sampleVisible, true, 'Empty passport should show 1 sample mockup stamp');
      await page.keyboard.press('Escape');
      assert.equal(await page.isVisible('#passport-modal'), true, 'Esc should leave Passport open');
      await page.click('#btn-close-passport');
      await page.waitForSelector('#passport-modal', { state: 'hidden' });

      // 2. Seed 10 earned stamps (8 on Page 1, 2 on Page 2)
      await page.evaluate(() => {
        const ids = [
          'penguin', 'whale', 'seal', 'weddell', 'narwhal',
          'leatherback', 'beaked_whale', 'bluefin_tuna', 'brinicle', 'hydrothermal',
        ];
        const episodes: Record<string, unknown> = {};
        for (const id of ids) {
          episodes[id] = {
            visited: true,
            lastScore: id === 'penguin' ? 9 : null,
            bestScore: id === 'penguin' ? 9 : null,
            medal: id === 'penguin' ? 'silver' : 'none',
            updatedAt: 1000,
          };
        }
        localStorage.setItem('deepforagers.passport.v1', JSON.stringify({
          version: 1,
          episodes,
          spottedSpecies: ['seal'],
        }));
      });
      await page.keyboard.press('p');
      await page.waitForSelector('#passport-modal:not(.hidden)');
      const p1Count = await page.locator('.passport-stamp-tile').count();
      assert.equal(p1Count, 8, 'Page 1 should display 8 earned stamps on desktop');
      const pageLabel1 = await page.textContent('#passport-page-indicator');
      assert.equal(pageLabel1?.trim(), 'Page 1 of 2');

      // Click penguin stamp -> flips coin to light back face; Esc does nothing; close button flips it back
      await page.click('[data-stamp-flip="penguin"]');
      await page.waitForSelector('[data-stamp-id="penguin"].is-flipped');
      await page.keyboard.press('Escape');
      assert.equal(await page.isVisible('[data-stamp-id="penguin"].is-flipped'), true, 'Esc should not flip stamp back');
      await page.click('[data-stamp-dismiss="penguin"]');
      await page.waitForFunction(() => !document.querySelector('[data-stamp-id="penguin"].is-flipped'));
      assert.equal(await page.isVisible('#passport-modal'), true, 'Dismissing stamp should leave Passport open');

      // Next page -> 2 stamps on Page 2
      await page.click('#btn-passport-next');
      const p2Count = await page.locator('.passport-stamp-tile').count();
      assert.equal(p2Count, 2, 'Page 2 should display remaining 2 earned stamps');
    } finally {
      await context.close();
    }
  });

  it('[interaction] Quiz shuffle opens penguin quiz twice and authored answer text marks correct', async () => {
    await runSmokeCheck('interaction', 'quiz-shuffle-correct-by-text', async () => {
      const penguinQuiz = getEpisodeQuiz('penguin');
      assert.ok(penguinQuiz && penguinQuiz.length > 0, 'Expected penguin quiz bank');
      const answerByPrompt = new Map<string, string>(
        penguinQuiz.map((q) => [q.prompt, q.options[q.correctIndex]!])
      );

      const session = await createTrackedSession(DESKTOP_VIEWPORT);
      try {
        const { page } = session;
        await page.goto(`${baseUrl}/?diver=penguin`, { waitUntil: 'domcontentloaded' });
        await page.evaluate(() => {
          localStorage.setItem(
            'deepforagers.passport.v1',
            JSON.stringify({
              version: 1,
              episodes: {
                penguin: {
                  visited: true,
                  lastScore: null,
                  bestScore: null,
                  medal: 'none',
                  updatedAt: 1000,
                },
              },
              spottedSpecies: [],
            })
          );
        });

        for (let run = 0; run < 2; run += 1) {
          await page.keyboard.press('p');
          await page.waitForSelector('#passport-modal:not(.hidden)');
          await page.click('[data-stamp-flip="penguin"]');
          await page.waitForSelector('[data-stamp-id="penguin"].is-flipped');
          await page.click('[data-stamp-quiz="penguin"]');
          await page.waitForSelector('#quiz-modal:not(.hidden)');

          const prompt = (await page.locator('.quiz-question-prompt').textContent())?.trim() ?? '';
          const expectedAnswer = answerByPrompt.get(prompt);
          assert.ok(expectedAnswer, `Expected authored answer for prompt: "${prompt}"`);

          const targetBtn = page.locator('.quiz-option-btn', {
            has: page.locator('.quiz-opt-text', { hasText: expectedAnswer }),
          }).first();
          await targetBtn.click();

          const feedbackClass = await page.locator('.quiz-feedback').getAttribute('class');
          assert.ok(
            feedbackClass?.includes('is-correct'),
            `Run ${run + 1}: picking authored answer text "${expectedAnswer}" must mark it correct`
          );

          await page.click('#btn-close-quiz');
          await page.waitForSelector('#quiz-modal', { state: 'hidden' });
        }

        session.assertClean('[interaction] quiz shuffle correct by text');
      } finally {
        await session.context.close();
      }
    });
  });

  it('[interaction] Story Panel switch: on/off, hold Kame, remembered after reload', () =>
    runSmokeCheck('interaction', 'story-panel-toggle', () => assertStoryPanelEssentialContract(createTrackedSession, baseUrl)));
  it('[interaction] Live Captions (CC): on/off, remembered after reload, text moves on', () =>
    runSmokeCheck('interaction', 'live-captions', () => assertLiveCaptionsEssentialContract(createTrackedSession, baseUrl)));
  it('[interaction] one story plays from chapter 4 to the end card, which closes again', () =>
    runSmokeCheck('interaction', 'story-to-its-end', () => assertStoryEndEssentialContract(createTrackedSession, baseUrl)));
  it('[interaction] Depth view: opens, has all 32 expeditions, card opens by mouse and touch, dive starts', () =>
    runSmokeCheck('interaction', 'depth-column', () => assertDepthColumnEssentialContract(createTrackedSession, baseUrl)));
  it('[interaction] Atlas group touch tap zooms in without opening a dive', () =>
    runSmokeCheck('interaction', 'atlas-cluster-tap', () => assertAtlasClusterTapContract(createTrackedSession, baseUrl)));
  it('[interaction] Quick Tour opens on first visit, pages through, closes, and does not come back', async () => {
    await runSmokeCheck('interaction', 'quick-tour-essential', async () => {
      const session = await createTrackedSession(DESKTOP_VIEWPORT, { allowQuickTourAutoOpen: true });
      try {
        const { page } = session;
        await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
        await page.locator('#quick-tour-modal:not(.hidden)').waitFor({ state: 'visible', timeout: 3_000 });
        assert.equal((await page.locator('#quick-tour-title').textContent())?.trim(), 'Explore the Living Ocean Atlas');

        for (let i = 0; i < 5; i++) {
          await page.locator('#btn-quick-tour-next').click();
        }
        await page.locator('#quick-tour-handover:not(.hidden)').waitFor({ state: 'visible' });
        assert.equal((await page.locator('#quick-tour-title').textContent())?.trim(), 'Make It Yours');

        await page.locator('#btn-quick-tour-close').click();
        await page.locator('#quick-tour-modal.hidden').waitFor({ state: 'attached' });

        await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(700);
        assert.equal(
          await page.locator('#quick-tour-modal').evaluate((el) => el.classList.contains('hidden')),
          true,
          'Quick Tour must not auto-open after seen flag is saved'
        );
        session.assertClean('[interaction] quick tour essential');
      } finally {
        await session.context.close();
      }
    });
  });
});
