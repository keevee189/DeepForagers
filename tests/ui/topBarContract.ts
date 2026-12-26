import assert from 'node:assert/strict';
import type { BrowserContext, Page } from 'playwright';

interface ContractSession {
  context: BrowserContext;
  page: Page;
  assertClean: (contextLabel: string) => void;
}

const PARTS = ['#btn-brand', '#btn-experience-card', '#btn-live-profile-chip', '#live-profile-switcher', '#btn-live-replay', '#btn-play-pause', '#btn-xray', '#btn-story-panel', '#btn-explorer-menu'];

/** Every visible button of the top bar, left to right: no two overlap, and the left ones share one height. */
async function assertBarFits(page: Page, label: string): Promise<void> {
  const boxes = await page.evaluate(
    (parts) =>
      parts.flatMap((sel) => {
        const r = document.querySelector(sel)!.getBoundingClientRect();
        return r.width > 0 ? [{ sel, left: r.left, right: r.right, height: r.height }] : [];
      }),
    PARTS
  );
  for (let i = 1; i < boxes.length; i++) {
    const [a, b] = [boxes[i - 1]!, boxes[i]!];
    assert.ok(a.right <= b.left + 0.5, `${label}: ${a.sel} ends at ${a.right}, ${b.sel} starts at ${b.left}`);
  }
  assert.ok(boxes.at(-1)!.right <= page.viewportSize()!.width, `${label}: the bar fits the screen`);
  const heights = boxes.filter((b) => !/play|xray|story-panel|explorer/.test(b.sel)).map((b) => Math.round(b.height));
  assert.equal(new Set(heights).size, 1, `${label}: heights ${heights.join(', ')}`);
}

/**
 * Contract test for `story-top-bar`: back icon, the story's own icon with the map pin's card (pauses, closes by a
 * second click, `Esc`, a click outside or another panel), and the dive menu on phones.
 */
export async function assertTopBarContract(createSession: () => Promise<ContractSession>, baseUrl: string): Promise<void> {
  const session = await createSession();
  const { page, context } = session;
  const cardOpen = (): Promise<boolean> => page.evaluate(() => !document.getElementById('experience-card')!.classList.contains('hidden'));
  const paused = (): Promise<boolean> => page.evaluate(() => document.getElementById('btn-play-pause')!.getAttribute('aria-label') === 'Play simulation');
  const focusedId = (): Promise<string> => page.evaluate(() => document.activeElement?.id ?? '');
  const text = (id: string): Promise<string> => page.evaluate((el) => document.getElementById(el)!.textContent!.trim(), id);
  const go = async (query: string): Promise<void> => {
    await page.goto(`${baseUrl}/?${query}&test=true`, { waitUntil: 'domcontentloaded' });
    await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });
  };
  const icon = page.locator('#btn-experience-card');

  try {
    for (const [width, height] of [[1280, 800], [1024, 768], [768, 1024], [641, 900], [390, 844], [360, 640], [320, 568], [844, 390]] as const) {
      await page.setViewportSize({ width, height });
      for (const query of ['episode=hammerhead_breath_hold', 'diver=leatherback']) {
        await go(query);
        await assertBarFits(page, `${width}x${height} ${query}`);
      }
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await go('episode=hammerhead_breath_hold&chapter=2');
    assert.deepEqual([await text('brand-title'), await text('brand-icon')], ['Hammerhead', '🦈']);
    const historyLength = await page.evaluate(() => history.length);
    await icon.click();
    assert.deepEqual([await cardOpen(), await paused(), await focusedId()], [true, true, 'experience-card']);
    assert.match(await text('experience-card'), /Scalloped Hammerhead/);
    assert.equal(await page.locator('#experience-card button').count(), 0, 'no start button inside the story');
    const box = (await page.locator('#experience-card').boundingBox())!;
    assert.ok(box.height > 150, `the whole card shows (${box.height} px)`);
    await icon.click();
    assert.deepEqual([await cardOpen(), await paused(), await focusedId()], [false, false, 'btn-experience-card'], 'second click');

    await icon.click();
    await page.keyboard.press('Escape');
    assert.deepEqual([await cardOpen(), await paused(), await focusedId()], [false, false, 'btn-experience-card'], 'Esc');
    assert.equal(await page.locator('#welcome-overlay').isVisible(), false, 'Esc closes only the card');

    await icon.click();
    await page.mouse.click(700, 120);
    assert.deepEqual([await cardOpen(), await paused()], [false, false], 'a click outside');

    await icon.click();
    await page.keyboard.press(',');
    assert.equal(await cardOpen(), false, 'Settings closes the card');
    await page.waitForTimeout(450); // the app ignores a second Esc for 380 ms
    await page.keyboard.press('Escape');

    await icon.click();
    await page.locator('#btn-play-pause').click();
    assert.deepEqual([await cardOpen(), await paused()], [false, false], 'Play goes on');

    await page.locator('#btn-play-pause').click();
    await icon.click();
    await icon.click();
    assert.equal(await paused(), true, 'a pause from before stays');

    await icon.click();
    await page.keyboard.press('ArrowRight');
    assert.equal(await cardOpen(), false, 'another story closes the card');
    assert.notEqual(await text('brand-title'), 'Hammerhead');
    await go('episode=hammerhead_breath_hold&chapter=2');
    await icon.click();
    await icon.click();
    assert.ok((await page.evaluate(() => history.length)) <= historyLength + 2, 'the card adds nothing to the history');

    // A fact card and the story's card replace each other
    const factOpen = (): Promise<boolean> => page.locator('#fact-popup').isVisible();
    await go('episode=hammerhead_breath_hold');
    for (let i = 0; i < 40 && !(await factOpen()); i++) await page.mouse.click(420 + (i % 10) * 40, 280 + Math.floor(i / 10) * 40);
    assert.equal(await factOpen(), true, 'an animal was clicked');
    await icon.click();
    assert.deepEqual([await factOpen(), await cardOpen(), await paused()], [false, true, true], 'the card replaces the fact card');
    await icon.click();
    assert.equal(await paused(), false);

    // Back within the same story closes the card too
    await page.evaluate(() => history.pushState(null, '', `${location.pathname}${location.search}`));
    await icon.click();
    await page.evaluate(() => history.back());
    await page.waitForFunction(() => document.getElementById('experience-card')!.classList.contains('hidden'));
    assert.equal(await paused(), false, 'Back within the story goes on');

    const touch = await context.browser()!.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    try {
      await touch.addInitScript(() => localStorage.setItem('deepforagers.settings', JSON.stringify({ storyPanelPhone: true })));
      const phone = await touch.newPage();
      await phone.goto(`${baseUrl}/?diver=whale&test=true`, { waitUntil: 'domcontentloaded' });
      const strip = await phone.evaluate(() => getComputedStyle(document.querySelector('.story-dock')!).backgroundColor);
      assert.equal(strip, 'rgba(0, 0, 0, 0)', 'no dark strip behind the Story card on touch screens');
      // At 2× speed a line says that there are no captions; it fits on the smallest phone
      await phone.setViewportSize({ width: 320, height: 568 });
      await phone.goto(`${baseUrl}/?episode=hammerhead_breath_hold&speed=2&test=true`, { waitUntil: 'domcontentloaded' });
      await phone.waitForFunction(() => document.getElementById('story-text')!.textContent === 'Closed captioning not available at 2× speed');
      assert.equal(await phone.locator('#story-text').evaluate((el) => el.scrollHeight <= el.clientHeight + 1), true);
    } finally {
      await touch.close();
    }

    // Dive menu on phones: by click, then by keyboard
    const menuOpen = (): Promise<boolean> => page.locator('#btn-live-profile-restart').isVisible();
    const chip = page.locator('#btn-live-profile-chip');
    for (const [width, height] of [[390, 844], [844, 390]] as const) {
      await page.setViewportSize({ width, height });
      await go('diver=whale');
      assert.equal(await page.locator('#btn-live-replay').isVisible(), false);
      await chip.click();
      assert.equal(await menuOpen(), true);
      await page.locator('.live-profile-btn[data-mode="deep"]').click();
      assert.deepEqual([await menuOpen(), await text('live-profile-chip-label')], [false, 'Deep']);
      assert.equal(await chip.getAttribute('aria-label'), 'Dive menu: Deep');
      await chip.focus();
      await page.keyboard.press('Enter');
      for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
      assert.equal(await focusedId(), 'btn-live-profile-restart');
      await page.keyboard.press('Enter');
      assert.deepEqual([await menuOpen(), await focusedId()], [false, 'btn-live-profile-chip']);
      for (const [mode, word] of [['typical', 'Typical'], ['deep', 'Deep'], ['sleep', 'Sleep 💤']] as const) {
        await chip.click();
        await page.locator(`.live-profile-btn[data-mode="${mode}"]`).click();
        await chip.click();
        assert.equal(await text('btn-live-profile-restart'), 'Start again');
        await page.locator('#btn-live-profile-restart').click();
        const pressed = await page.locator('.live-profile-btn[aria-pressed="true"]').getAttribute('data-mode');
        assert.deepEqual([await text('live-profile-chip-label'), pressed], [word, mode], 'Start again keeps the pace');
        assert.equal(new URL(page.url()).searchParams.get('mode') ?? 'typical', mode);
      }
      await icon.click();
      await chip.click();
      assert.deepEqual([await cardOpen(), await menuOpen()], [false, true], 'the menu closes the card');
      await icon.click();
      assert.deepEqual([await cardOpen(), await menuOpen()], [true, false], 'the card closes the menu');
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await go('episode=hammerhead_breath_hold');
    assert.deepEqual([await chip.isVisible(), await page.locator('#btn-live-replay').isVisible()], [false, true], 'stories keep Replay');

    await page.locator('#btn-brand').click();
    await page.locator('#welcome-overlay').waitFor({ state: 'visible' });
    session.assertClean('[interaction] top-bar');
  } finally {
    await context.close();
  }
}
