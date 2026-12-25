import assert from 'node:assert/strict';
import type { BrowserContext, Page } from 'playwright';

interface ContractSession {
  context: BrowserContext;
  page: Page;
  assertClean: (contextLabel: string) => void;
}

const AMERICAS_CLUSTER = '.atlas-cluster[data-cluster-id="americas_hawaii"]';

/** Contract test for Atlas cluster touch taps: zoom in at once without opening a dive; hybrid mouse hover stays intact. */
export async function assertAtlasClusterTapContract(
  createSession: (viewport?: { width: number; height: number }) => Promise<ContractSession>,
  baseUrl: string
): Promise<void> {
  const host = await createSession({ width: 390, height: 844 });
  try {
    const browser = host.context.browser();
    assert.ok(browser, 'Chromium browser must be initialized');

    const phone = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: 'block',
    });
    try {
      const page = await phone.newPage();
      await phone.addInitScript(() => {
        Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true });
        try {
          window.localStorage.setItem('deepforagers.quickTourSeen', '1');
        } catch {
          // Ignore restricted storage contexts
        }
      });

      for (const dy of [0, -12, 12]) {
        await page.goto(`${baseUrl}/?test=true`, { waitUntil: 'domcontentloaded' });
        const cluster = page.locator(AMERICAS_CLUSTER);
        await cluster.waitFor({ state: 'visible' });
        await cluster.scrollIntoViewIfNeeded();
        const box = await cluster.boundingBox();
        assert.ok(box, `Expected bounding box for ${AMERICAS_CLUSTER} (dy=${dy})`);

        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2 + dy);
        await page.waitForTimeout(400);

        const url = page.url();
        assert.doesNotMatch(url, /[?&](diver|episode)=/, `Tap at dy=${dy} must not launch a dive, got ${url}`);
        assert.equal(
          await page.locator('#welcome-overlay').evaluate((el) => el.classList.contains('hidden')),
          false,
          `Tap at dy=${dy} must keep #welcome-overlay visible`
        );
        assert.equal(
          await page.locator('#btn-atlas-back').isVisible(),
          true,
          `Tap at dy=${dy} must zoom into the cluster (#btn-atlas-back visible)`
        );
      }
    } finally {
      await phone.close();
    }

    // Hybrid touch + mouse device: mouse hover preview must still work after a touch tap.
    const hybrid = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      hasTouch: true,
      serviceWorkers: 'block',
    });
    try {
      const page = await hybrid.newPage();
      await hybrid.addInitScript(() => {
        Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true });
        try {
          window.localStorage.setItem('deepforagers.quickTourSeen', '1');
        } catch {
          // Ignore restricted storage contexts
        }
      });
      await page.goto(`${baseUrl}/?test=true`, { waitUntil: 'domcontentloaded' });
      const cluster = page.locator('.atlas-cluster').first();
      await cluster.waitFor({ state: 'visible' });
      const clusterId = await cluster.getAttribute('data-cluster-id');
      assert.ok(clusterId, 'Expected data-cluster-id on desktop cluster');
      const desktopCluster = page.locator(`.atlas-cluster[data-cluster-id="${clusterId}"]`);
      await desktopCluster.tap();
      await page.locator('#btn-atlas-back').waitFor({ state: 'visible' });
      await page.locator('#btn-atlas-back').click();
      await page.waitForTimeout(750);
      await desktopCluster.waitFor({ state: 'visible' });
      // The map ignores the mouse until its zoom has ended, however long that takes here: keep moving, as a hand does
      const card = page.locator('#atlas-preview-card');
      for (let i = 0; i < 50 && !(await card.isVisible()); i++) {
        const at = await desktopCluster.boundingBox();
        if (at) await page.mouse.move(at.x + at.width / 2 + (i % 2) * 8, at.y + at.height / 2);
        await page.waitForTimeout(200);
      }
      assert.ok(await card.isVisible(), 'A mouse still opens the card after a touch');
    } finally {
      await hybrid.close();
    }

    host.assertClean('[interaction] atlas-cluster-tap');
  } finally {
    await host.context.close();
  }
}
