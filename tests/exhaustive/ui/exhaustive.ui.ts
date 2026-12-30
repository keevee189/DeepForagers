/**
 * @fileoverview Exhaustive headless Chromium UI tests split out from `tests/ui/smoke.ui.ts`
 * per `plans/fixes/essential-tests/DESIGN.md` §2.4. Zero checks are dropped: every check
 * runs in either `tests/ui/smoke.ui.ts` (essential) or here (exhaustive).
 */

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  chromium, type Browser, type BrowserContext, type ConsoleMessage, type Page, type Response,
} from "playwright";
import { createAppServer, type InteractionStreamFn } from "../../../ts/server.js";
import { assertTopBarContract } from "../../ui/topBarContract.js";
import { assertDepthColumnContract, assertDepthPreviewContract } from "../../ui/depthColumnContract.js";
import { assertAtlasPreviewCardContract } from "../../ui/atlasPreviewCardContract.js";
import { assertHudPanelsContract } from "../../ui/hudPanelsContract.js";
import { assertViewShortcutsContract } from "../../ui/viewShortcutsContract.js";
import { assertKeyboardFocusContract } from "../../ui/keyboardFocusContract.js";
import { assertStoryEndContract } from "../../ui/storyEndContract.js";
import { assertLiveCaptionsContract } from "../../ui/liveCaptionsContract.js";
import { assertLandscapeVoicePanelContract, assertStoryPanelContract } from "../../ui/storyPanelContract.js";
import { assertPhoneViewContract } from "../../ui/phoneViewContract.js";

interface TrackedSession {
  context: BrowserContext;
  page: Page;
  assertClean: (contextLabel: string) => void;
}

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
const ESC_WAIT_MS = 500;
const MOBILE_VIEWPORT = { width: 390, height: 844 } as const;
const DESKTOP_VIEWPORT = { width: 1280, height: 800 } as const;

let server: http.Server | null = null;
let browser: Browser | null = null;
let baseUrl = "";

async function runSmokeCheck(_tag: string, _name: string, fn: () => Promise<void>): Promise<void> {
  await fn();
}

async function createTrackedSession(
  viewport: { width: number; height: number } = DESKTOP_VIEWPORT,
  options?: { allowQuickTourAutoOpen?: boolean }
): Promise<TrackedSession> {
  assert.ok(browser, "Chromium browser must be initialized");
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

describe("DeepForagers Exhaustive UI Tests", { concurrency: 2 }, () => {
  before(async () => {
    const mockInteractionStream: InteractionStreamFn = async function* () {
      yield { type: "delta", text: "Exhaustive test offline Gemini reply." };
      yield { type: "done", interactionId: "exhaustive-test-1" };
    };
    server = createAppServer({
      rootDir: REPO_ROOT,
      createInteractionStream: mockInteractionStream,
    });
    await new Promise<void>((resolve) => {
      server!.listen(0, "127.0.0.1", () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
    const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;
    browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  });

  after(async () => {
    try {
      if (browser) {
        await browser.close();
        browser = null;
      }
    } finally {
      if (server) {
        const srv = server;
        server = null;
        await new Promise<void>((resolve) => {
          srv.closeAllConnections();
          srv.close(() => resolve());
        });
      }
    }
  });

  it('[interaction] Tab order from page load and Gemini drawer non-trapping', async () => {
    await runSmokeCheck('interaction', 'tab-order-and-gemini-focus', async () => {
      const session = await createTrackedSession(DESKTOP_VIEWPORT);
      try {
        const { page } = session;
        await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
        await page.locator('#welcome-overlay').waitFor({ state: 'visible' });

        await page.keyboard.press('Tab');
        const firstStop = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return { valid: false, hiddenAncestor: false, width: 0, height: 0 };
          const r = el.getBoundingClientRect();
          const hiddenAncestor = Boolean(el.closest('.hidden'));
          return { valid: true, hiddenAncestor, width: r.width, height: r.height };
        });
        assert.equal(firstStop.valid, true, 'First Tab from landing should focus an interactive element');
        assert.equal(firstStop.hiddenAncestor, false, 'First Tab target must not sit inside .hidden');
        assert.ok(firstStop.width > 0 && firstStop.height > 0, 'First Tab target must have visible geometry');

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
          const btn = document.getElementById('btn-story-archive') as HTMLButtonElement | null;
          return Boolean(btn && !btn.disabled);
        });
        await page.keyboard.press('k');
        await page.waitForFunction(() =>
          !(document.getElementById('gemini-drawer')?.classList.contains('hidden') ?? true)
        );

        await page.locator('#btn-brand').focus();
        await page.keyboard.press('Tab');
        const externalTab = await page.evaluate(() => {
          const active = document.activeElement;
          const drawer = document.getElementById('gemini-drawer');
          return {
            tag: active?.tagName ?? '',
            id: active?.id ?? '',
            inDrawer: Boolean(active && drawer?.contains(active)),
          };
        });
        assert.equal(
          externalTab.inDrawer,
          false,
          'Tab from outside controls should not hijack focus into Gemini drawer'
        );

        await page.locator('#gemini-chat-input').fill('test');
        await page.locator('#btn-gemini-send').focus();
        await page.keyboard.press('Tab');
        const wrappedId = await page.evaluate(() => document.activeElement?.id ?? '');
        assert.equal(
          wrappedId,
          'gemini-chat-input',
          'Tab from #btn-gemini-send should wrap cleanly to #gemini-chat-input'
        );

        await page.waitForTimeout(ESC_WAIT_MS);
        await page.keyboard.press('Escape');
        await page.waitForFunction(() =>
          document.getElementById('gemini-drawer')?.classList.contains('hidden') ?? false
        );

        session.assertClean('[interaction] tab order');
      } finally {
        await session.context.close();
      }
    });
  });

  it('[interaction] Atlas arrow navigation, cluster Enter/Esc focus restore, and list-view guard', async () => {
    await runSmokeCheck('interaction', 'atlas-arrow-navigation', async () => {
      const session = await createTrackedSession(DESKTOP_VIEWPORT);
      try {
        const { page } = session;
        await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() =>
          document.querySelectorAll('.atlas-cluster, .atlas-pin').length > 0
        );

        const initialFocused = await page.evaluate(() => {
          const focused = [...document.querySelectorAll<HTMLElement>('.atlas-cluster.is-focused, .atlas-pin.is-focused')];
          const card = document.getElementById('atlas-preview-card');
          return {
            count: focused.length,
            cardHidden: card?.classList.contains('hidden') ?? true,
          };
        });
        assert.equal(initialFocused.count, 1, 'Expected exactly one .is-focused Atlas target on load');
        assert.equal(initialFocused.cardHidden, true, 'Expected preview card hidden on initial halo-only load');

        // ArrowRight moves focus immediately while keeping preview hidden until the 1 s dwell
        await page.keyboard.press('ArrowRight');
        const duringDwell = await page.evaluate(() => ({
          focusedCount: document.querySelectorAll('.atlas-cluster.is-focused, .atlas-pin.is-focused').length,
          cardHidden: document.getElementById('atlas-preview-card')?.classList.contains('hidden') ?? true,
        }));
        assert.equal(duringDwell.focusedCount, 1, 'Expected exactly one .is-focused target after ArrowRight');
        assert.equal(duringDwell.cardHidden, true, 'Expected preview card to stay hidden during arrow-key dwell');

        await page.waitForFunction(() => {
          const card = document.getElementById('atlas-preview-card');
          return card !== null && !card.classList.contains('hidden');
        });

        // Escape dismisses the preview card while keeping the .is-focused halo
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => {
          const card = document.getElementById('atlas-preview-card');
          return card === null || card.classList.contains('hidden');
        });
        assert.equal(
          await page.locator('.atlas-cluster.is-focused, .atlas-pin.is-focused').count(),
          1,
          'Expected .is-focused halo to remain after Escape dismisses preview card'
        );

        // Hover/focus a cluster orb, Enter to zoom in, Esc to step out and restore that cluster orb
        const firstCluster = page.locator('.atlas-cluster').first();
        const clusterId = await firstCluster.getAttribute('data-cluster-id');
        assert.ok(clusterId, 'Expected at least one Atlas cluster orb');
        await firstCluster.hover();
        await page.waitForFunction(
          (id) =>
            document.querySelector<HTMLElement>('.atlas-cluster.is-focused')?.dataset.clusterId === id,
          clusterId
        );

        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.querySelectorAll('.atlas-cluster').length === 0);
        assert.equal(
          await page.locator('.atlas-pin.is-focused').count(),
          1,
          'Expected exactly one focused pin inside zoomed cluster'
        );

        // Wait past the 380ms Esc debounce, open preview via ArrowRight, verify 1st Esc closes card and 2nd Esc steps out
        await page.waitForTimeout(420);
        await page.keyboard.press('ArrowRight');
        await page.waitForFunction(() => {
          const card = document.getElementById('atlas-preview-card');
          return card !== null && !card.classList.contains('hidden');
        });
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => {
          const card = document.getElementById('atlas-preview-card');
          return card === null || card.classList.contains('hidden');
        });
        assert.equal(
          await page.locator('.atlas-cluster').count(),
          0,
          'First Escape should dismiss preview card without stepping out of cluster'
        );

        await page.waitForTimeout(420);
        await page.keyboard.press('Escape');
        await page.waitForFunction(
          (id) =>
            document.querySelector<HTMLElement>('.atlas-cluster.is-focused')?.dataset.clusterId === id,
          clusterId
        );

        // List view guard: ArrowRight must not change focused target when list view is active
        await page.locator('#btn-view-list').click();
        await page.waitForFunction(
          () => !(document.getElementById('atlas-list-view')?.classList.contains('hidden') ?? true)
        );
        await page.keyboard.press('ArrowRight');
        const stillSameCluster = await page.evaluate(
          (id) =>
            document.querySelector<HTMLElement>('.atlas-cluster.is-focused')?.dataset.clusterId === id,
          clusterId
        );
        assert.equal(stillSameCluster, true, 'ArrowRight in list view must not change Atlas focus');

        session.assertClean('[interaction] atlas arrow navigation');
      } finally {
        await session.context.close();
      }
    });
  });

  it('[interaction] Ocean Reel enter, clip cycle, and Esc exit', async () => {
    await runSmokeCheck('interaction', 'ocean-reel-cycle-and-exit', async () => {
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
        assert.equal(await page.locator('#screensaver-pill').count(), 0, 'legacy bottom pill removed');
        assert.equal(await page.locator('#btn-screensaver-dismiss').isVisible(), true, 'dismiss button visible');
        await assertNonBlankCanvas(page, '#ocean-canvas');

        const firstClipTitle = await page.locator('#screensaver-editorial-title').innerText();
        await page.waitForFunction(
          (prev: string) => {
            const title = document.getElementById('screensaver-editorial-title')?.textContent?.trim() ?? '';
            return title.length > 0 && title !== 'Ocean Reel' && title !== prev;
          },
          firstClipTitle,
          { timeout: 16_000 }
        );
        await assertNonBlankCanvas(page, '#ocean-canvas');

        await page.locator('#btn-screensaver-dismiss').click();
        await page.waitForFunction(() =>
          !(document.getElementById('welcome-overlay')?.classList.contains('hidden') ?? true)
        );

        session.assertClean('[interaction] ocean reel');
      } finally {
        await session.context.close();
      }
    });
  });

  it('[interaction] Story-Archive ghost pill WAAPI final keyframe lands inside #btn-story-archive', async () => {
    await runSmokeCheck('interaction', 'story-archive-ghost-endpoint', async () => {
      for (const vp of [
        { name: 'desktop', size: DESKTOP_VIEWPORT },
        { name: 'mobile', size: MOBILE_VIEWPORT },
      ] as const) {
        const session = await createTrackedSession(vp.size);
        try {
          const { page } = session;
          await session.context.addInitScript(() => window.localStorage.setItem('deepforagers.settings', JSON.stringify({ liveCaptions: false, storyPanel: true, storyPanelPhone: true }))); await page.goto(`${baseUrl}/?diver=penguin&mode=typical`, { waitUntil: 'domcontentloaded' });
          await page.waitForFunction(() => {
            const welcome = document.getElementById('welcome-overlay');
            const title = document.getElementById('story-title');
            return Boolean(
              welcome?.classList.contains('hidden') && title && title.textContent?.trim().length
            );
          });

          await page.keyboard.press('2');
          await page.waitForFunction(() => {
            const ghost = document.querySelector('.story-fly-ghost') as HTMLElement | null;
            return Boolean(ghost && ghost.getAnimations().length > 0);
          });

          const result = await page.evaluate(() => {
            const ghost = document.querySelector('.story-fly-ghost') as HTMLElement | null;
            const archive = document.getElementById('btn-story-archive');
            if (!ghost || !archive) return null;
            const anim = ghost.getAnimations()[0];
            const effect = anim?.effect as KeyframeEffect | null;
            const kfs = effect?.getKeyframes() ?? [];
            const last = kfs[kfs.length - 1];
            const transform = String(last?.transform ?? '');
            const match = /translate3d\(([-\d.]+)px,\s*([-\d.]+)px/.exec(transform);
            if (!match) return { ok: false, reason: `Unexpected transform: ${transform}` };
            const dx = Number(match[1]);
            const dy = Number(match[2]);
            const startLeft = parseFloat(ghost.style.left || '0');
            const startTop = parseFloat(ghost.style.top || '0');
            const centerX = startLeft + dx + ghost.offsetWidth * 0.5;
            const centerY = startTop + dy + ghost.offsetHeight * 0.5;
            const box = archive.getBoundingClientRect();
            const inside =
              centerX >= box.left &&
              centerX <= box.right &&
              centerY >= box.top &&
              centerY <= box.bottom;
            return {
              ok: inside,
              reason: `center=(${centerX.toFixed(1)}, ${centerY.toFixed(1)}) vs box=(${box.left.toFixed(1)}..${box.right.toFixed(1)}, ${box.top.toFixed(1)}..${box.bottom.toFixed(1)})`,
            };
          });

          assert.ok(result, `${vp.name}: expected ghost and archive box`);
          assert.equal(result.ok, true, `${vp.name}: ${result.reason}`);
          session.assertClean(`[interaction] story-archive-ghost-endpoint (${vp.name})`);
        } finally {
          await session.context.close();
        }
      }
    });
  });

  it('[interaction] kame-hold-hint readable on touch phone, no live-token on chat mic tap, typing k keeps drawer open', async () => {
    await runSmokeCheck('interaction', 'kame-hold-hint-and-chat-mic-guards', async () => {
      assert.ok(browser, 'Chromium browser must be initialized');
      const touchContext = await browser.newContext({
        viewport: MOBILE_VIEWPORT,
        isMobile: true,
        hasTouch: true,
      });
      await touchContext.addInitScript(() => {
        Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true });
        window.localStorage.setItem('deepforagers.voiceQaEnabled', 'true');
      });
      const page = await touchContext.newPage();
      let liveTokenRequests = 0;
      page.on('request', (req) => {
        if (req.url().includes('/api/live-token')) liveTokenRequests += 1;
      });
      try {
        await page.goto(`${baseUrl}/?episode=sailfish_invisible_sword`, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => {
          const hint = document.getElementById('kame-hold-hint');
          return Boolean(hint && !hint.classList.contains('hidden') && hint.getBoundingClientRect().height > 0);
        });

        // M2: .story-dock must not have paint containment and #kame-hold-hint sits inside viewport
        const hintCheck = await page.evaluate(() => {
          const dock = document.querySelector('.story-dock') as HTMLElement | null;
          const hint = document.getElementById('kame-hold-hint');
          if (!dock || !hint) return { ok: false, reason: 'missing dock or hint' };
          const contain = getComputedStyle(dock).contain;
          const rect = hint.getBoundingClientRect();
          const inViewport =
            rect.width > 0 &&
            rect.height > 0 &&
            rect.left >= 0 &&
            rect.top >= 0 &&
            rect.right <= window.innerWidth &&
            rect.bottom <= window.innerHeight;
          return {
            ok: !contain.includes('paint') && inViewport,
            reason: `contain=${contain}, rect=${JSON.stringify(rect.toJSON())}`,
          };
        });
        assert.equal(hintCheck.ok, true, `M2: ${hintCheck.reason}`);

        // Open Kame drawer, test R10 (typing "k" in #gemini-chat-input keeps drawer open), then tap chat mic (S1)
        await page.click('#btn-story-archive');
        await page.waitForFunction(() => {
          const d = document.getElementById('gemini-drawer');
          return Boolean(d && !d.classList.contains('hidden'));
        });

        // R10: typing "k" in #gemini-chat-input keeps drawer open
        await page.focus('#gemini-chat-input');
        await page.keyboard.type('k');
        const r10 = await page.evaluate(() => {
          const d = document.getElementById('gemini-drawer');
          const input = document.getElementById('gemini-chat-input') as HTMLInputElement | null;
          return {
            open: Boolean(d && !d.classList.contains('hidden')),
            val: input?.value ?? '',
          };
        });
        assert.equal(r10.open, true, 'R10: typing k in chat input must keep drawer open');
        assert.equal(r10.val, 'k');

        // Clear input so #btn-gemini-send returns to mic mode, then tap -> no /api/live-token request (S1)
        await page.fill('#gemini-chat-input', '');
        await page.click('#btn-gemini-send');
        await page.waitForTimeout(100);
        assert.equal(liveTokenRequests, 0, 'S1: tapping chat mic must not request /api/live-token');
      } finally {
        await touchContext.close();
      }
    });
  });

  it('expressive routes apply flags, mirror replaceState on Esc, share explicit URL, and handle autoplay pill', async () => {
    await runSmokeCheck('interaction', 'expressive routes contract', async () => {
      const session = await createTrackedSession(DESKTOP_VIEWPORT);
      try {
        const { page } = session;
        await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: baseUrl });
        await page.goto(`${baseUrl}/?episode=brinicle&hud=0&xray=0&audio=0&commentary=0&chapter=2&speed=0.5&test=true`, {
          waitUntil: 'domcontentloaded',
        });
        await page.waitForSelector('#ocean-canvas');
        assert.equal(
          await page.locator('#app').evaluate((el) => el.classList.contains('cinema-mode')),
          true,
          'hud=0 must enable cinema-mode'
        );
        assert.equal(
          await page.locator('#btn-xray').getAttribute('aria-pressed'),
          'false',
          'xray=0 must disable X-Ray'
        );
        assert.equal(
          await page.locator('.speed-seg-btn[data-speed="0.5"]').getAttribute('aria-pressed'),
          'true',
          'speed=0.5 must select the 0.5x speed button'
        );
        assert.equal(
          await page.locator('#autoplay-unlock-pill').evaluate((el) => el.classList.contains('hidden')),
          true,
          'autoplay pill must stay hidden when audio=0 & commentary=0'
        );

        await page.waitForTimeout(450);
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => !document.getElementById('app')?.classList.contains('cinema-mode'));
        const afterEscUrl = new URL(page.url());
        assert.equal(afterEscUrl.searchParams.get('hud'), null, 'exiting cinema mode should omit default hud');
        assert.equal(afterEscUrl.searchParams.get('speed'), '0.5', 'live replaceState must preserve non-default speed');
        assert.equal(afterEscUrl.searchParams.get('test'), 'true', 'live replaceState must preserve test=true');

        await page.click('#btn-explorer-menu');
        await page.waitForSelector('#btn-share-episode:visible');
        await page.click('#btn-share-episode');
        await page.waitForSelector('#share-toast.is-visible');
        assert.equal((await page.locator('#share-toast').textContent())?.trim(), 'Link copied!');
        const focusedId = await page.evaluate(() => document.activeElement?.id ?? '');
        assert.equal(focusedId, 'btn-explorer-menu', 'Share Episode must restore focus to #btn-explorer-menu');

        // S1 & S2: Denied clipboard + failed execCommand fallback keeps focus and shows toast feedback
        await page.evaluate(() => {
          Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: { writeText: () => Promise.reject(new Error('denied')) },
          });
          document.execCommand = () => false;
        });
        await page.click('#btn-explorer-menu');
        await page.waitForSelector('#btn-share-episode:visible');
        await page.click('#btn-share-episode');
        await page.waitForFunction(
          () => document.getElementById('share-toast')?.textContent?.includes("Couldn't copy") ?? false
        );
        assert.equal(
          (await page.locator('#share-toast').textContent())?.trim(),
          "Couldn't copy — link is in the address bar"
        );
        assert.equal(
          await page.evaluate(() => document.activeElement?.id ?? ''),
          'btn-explorer-menu',
          'Share Episode fallback failure must keep focus on #btn-explorer-menu'
        );

        await page.goto(`${baseUrl}/?episode=brinicle&commentary=1&speed=2&test=true`, {
          waitUntil: 'domcontentloaded',
        });
        await page.waitForSelector('#ocean-canvas');
        assert.equal(
          await page.locator('#autoplay-unlock-pill').evaluate((el) => el.classList.contains('hidden')),
          true,
          'autoplay pill must stay hidden for commentary=1 when speed=2 suppresses narration'
        );

        await page.goto(`${baseUrl}/?episode=brinicle&audio=1&commentary=1&speed=1&test=true`, {
          waitUntil: 'domcontentloaded',
        });
        await page.waitForSelector('#autoplay-unlock-pill:not(.hidden)');
        assert.equal(
          (await page.locator('#autoplay-unlock-label').textContent())?.trim(),
          'Tap screen for narration & ocean sounds'
        );
        await page.click('#autoplay-unlock-pill');
        await page.waitForSelector('#autoplay-unlock-pill', { state: 'hidden' });

        session.assertClean('[interaction] expressive routes contract');
      } finally {
        await session.context.close();
      }
    });
  });

  it("[interaction] Story Panel details: title toast, Kame coordinates, border states, landscape phone & phone view", () =>
    runSmokeCheck("interaction", "story-panel-details", async () => {
      await assertStoryPanelContract(createTrackedSession, baseUrl);
      await assertLandscapeVoicePanelContract(createTrackedSession, baseUrl);
      await assertPhoneViewContract(createTrackedSession, baseUrl);
    }));
  it("[interaction] Live Captions (CC) details: 2-line pieces at every width; Esc order and Quick Tour focus", () =>
    runSmokeCheck("interaction", "live-captions-details", async () => {
      await assertLiveCaptionsContract(createTrackedSession, baseUrl);
      await assertKeyboardFocusContract(createTrackedSession, baseUrl);
    }));
  it("[interaction] one story plays through all its chapters to the end card (full)", () =>
    runSmokeCheck("interaction", "story-to-its-end-full", () => assertStoryEndContract(createTrackedSession, baseUrl)));
  it("[interaction] Top bar: back, story icon with its card, dive menu on phones", () =>
    runSmokeCheck("interaction", "top-bar", () => assertTopBarContract(createTrackedSession, baseUrl)));
  it("[interaction] Depth view details: fit, hover, keyboard, search, touch, groups, fixed card and window sizes", () =>
    runSmokeCheck("interaction", "depth-column-details", async () => {
      await assertDepthColumnContract(createTrackedSession, baseUrl);
      await assertDepthPreviewContract(createTrackedSession, baseUrl);
    }));
  it("[interaction] Atlas preview card position never cuts off its start button", () =>
    runSmokeCheck("interaction", "atlas-preview-card-position", () => assertAtlasPreviewCardContract(createTrackedSession, baseUrl)));
  it("[interaction] A, D and I switch the landing view, close small popups and keep focus visible", () =>
    runSmokeCheck("interaction", "view-shortcuts", () => assertViewShortcutsContract(createTrackedSession, baseUrl)));
  it('[interaction] Quick Tour onboarding, ?test=true suppression, Settings replay & Episode Highlights title', async () => {
    await runSmokeCheck('interaction', 'quick-tour-and-highlights-contract', async () => {
      const session = await createTrackedSession(DESKTOP_VIEWPORT, { allowQuickTourAutoOpen: true });
      try {
        const { page } = session;

        // S1: ?test=true suppresses first-load auto-open and fetches zero /media/quick-tour/ assets
        const quickTourMediaBeforeOpen: string[] = [];
        const onReq = (req: { url(): string }): void => {
          if (req.url().includes('/media/quick-tour/')) {
            quickTourMediaBeforeOpen.push(req.url());
          }
        };
        page.on('request', onReq);
        await page.goto(`${baseUrl}/?test=true`, { waitUntil: 'domcontentloaded' });
        await page.locator('#btn-screensaver').waitFor({ state: 'visible' });
        await page.waitForTimeout(700);
        page.off('request', onReq);
        assert.deepEqual(
          quickTourMediaBeforeOpen,
          [],
          'Quick Tour media must not download before the tour opens'
        );
        assert.equal(
          await page.locator('#quick-tour-modal').evaluate((el) => el.classList.contains('hidden')),
          true,
          '?test=true must suppress first-load Quick Tour auto-open'
        );
        assert.equal(
          (await page.locator('#btn-screensaver').textContent())?.trim(),
          '✦ Highlights',
          '#btn-screensaver label must read ✦ Highlights'
        );
        assert.equal(await page.locator('#btn-screensaver-idle').count(), 0);
        assert.equal(await page.locator('#btn-reel-prompt-idle').count(), 0);

        // Fresh load without ?test=true auto-opens Quick Tour once
        await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
        await page.locator('#quick-tour-modal:not(.hidden)').waitFor({ state: 'visible', timeout: 3_000 });
        assert.equal((await page.locator('#quick-tour-title').textContent())?.trim(), 'Explore the Living Ocean Atlas');

        // Keyboard ArrowRight navigates through all 6 slides to handover buttons
        for (let i = 0; i < 5; i++) {
          await page.keyboard.press('ArrowRight');
        }
        await page.locator('#quick-tour-handover:not(.hidden)').waitFor({ state: 'visible' });
        assert.equal((await page.locator('#quick-tour-title').textContent())?.trim(), 'Make It Yours');

        // Handover button closes Quick Tour and launches Episode Highlights with Candidate C title
        await page.locator('#btn-quick-tour-highlights').click();
        await page.locator('#quick-tour-modal.hidden').waitFor({ state: 'attached' });
        await page.locator('#screensaver-editorial:not(.hidden)').waitFor({ state: 'visible' });
        const eyebrow = (await page.locator('#screensaver-editorial-eyebrow').textContent())?.trim() ?? '';
        assert.ok(
          eyebrow === 'HERO FORAGER' || eyebrow === 'DEEP-SEA STORY',
          `Unexpected editorial eyebrow: ${eyebrow}`
        );

        // Esc exits Episode Highlights cleanly; reload stays dismissed because seen flag persisted
        await page.waitForTimeout(ESC_WAIT_MS);
        await page.keyboard.press('Escape');
        await page.waitForFunction(() =>
          !(document.getElementById('welcome-overlay')?.classList.contains('hidden') ?? true)
        );
        await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(700);
        assert.equal(
          await page.locator('#quick-tour-modal').evaluate((el) => el.classList.contains('hidden')),
          true,
          'Quick Tour must not auto-open after seen flag is saved'
        );

        // Settings replay works on a dive route and closes #settings-popover first
        await page.goto(`${baseUrl}/?episode=brinicle&test=true`, { waitUntil: 'domcontentloaded' });
        await page.locator('#btn-explorer-menu').waitFor({ state: 'visible' });
        await page.locator('#btn-explorer-menu').click();
        await page.locator('#btn-settings').waitFor({ state: 'visible' });
        await page.locator('#btn-settings').click();
        await page.locator('#btn-quick-tour').waitFor({ state: 'visible' });
        await page.locator('#btn-quick-tour').click();
        await page.locator('#quick-tour-modal:not(.hidden)').waitFor({ state: 'visible' });
        assert.equal(
          await page.locator('#settings-popover').evaluate((el) => el.matches(':popover-open')),
          false,
          'Settings popover must close before Quick Tour opens'
        );
        await page.waitForTimeout(ESC_WAIT_MS);
        await page.keyboard.press('Escape');
        await page.locator('#quick-tour-modal.hidden').waitFor({ state: 'attached' });
        assert.equal(
          await page.evaluate(() => document.activeElement?.id ?? ''),
          'btn-explorer-menu',
          'Closing Quick Tour opened from Settings must restore focus to #btn-explorer-menu'
        );

        await assertHudPanelsContract(page, baseUrl);
        // M1: Mobile 390×844 longest Episode Highlights title must stay clear of top-right × dismiss
        await page.setViewportSize(MOBILE_VIEWPORT);
        await page.goto(`${baseUrl}/?test=true`, { waitUntil: 'domcontentloaded' });
        await page.locator('#btn-screensaver').waitFor({ state: 'visible' });
        await page.locator('#btn-screensaver').click();
        await page.locator('#screensaver-editorial:not(.hidden)').waitFor({ state: 'visible' });
        const titleGap = await page.evaluate(() => {
          const titleEl = document.getElementById('screensaver-editorial-title');
          const dismissEl = document.getElementById('btn-screensaver-dismiss');
          if (!titleEl || !dismissEl) return null;
          titleEl.textContent = 'Great Barrier Reef Mass Coral Spawning';
          const range = document.createRange();
          range.selectNodeContents(titleEl);
          const rects = Array.from(range.getClientRects());
          const titleRight = Math.max(...rects.map((r) => r.right), 0);
          const dismissLeft = dismissEl.getBoundingClientRect().left;
          return { titleRight, dismissLeft, gap: dismissLeft - titleRight };
        });
        assert.ok(titleGap && titleGap.gap >= 8, `Expected mobile title right edge clear of dismiss button, got ${JSON.stringify(titleGap)}`);
        session.assertClean('[interaction] quick tour, episode highlights & hud-shrink-panels');
      } finally {
        await session.context.close();
      }
    });
  });
});
