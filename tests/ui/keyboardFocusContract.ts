import assert from 'node:assert/strict';
import type { BrowserContext, Page } from 'playwright';

interface ContractSession {
  context: BrowserContext;
  page: Page;
  assertClean: (contextLabel: string) => void;
}

/**
 * Contract test for `quick-fixes-20261224`:
 * - `Esc` closes Shortcuts first and Settings second when Shortcuts was opened from Settings
 * - `Tab` and `Shift+Tab` never leave the open Quick Tour
 */
export async function assertKeyboardFocusContract(
  createSession: () => Promise<ContractSession>,
  baseUrl: string
): Promise<void> {
  const session = await createSession();
  const { page, context } = session;
  const isOpen = (id: string): Promise<boolean> =>
    page.evaluate((el) => document.getElementById(el)!.matches(':popover-open'), id);
  const focusedId = (): Promise<string> => page.evaluate(() => document.activeElement?.id ?? '');

  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/?diver=whale&test=true`, { waitUntil: 'domcontentloaded' });
    await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });
    await page.keyboard.press(',');
    await page.locator('#btn-shortcuts').click();
    assert.deepEqual([await isOpen('settings-popover'), await isOpen('shortcuts-popover')], [true, true]);
    await page.keyboard.press('Escape');
    assert.deepEqual([await isOpen('settings-popover'), await isOpen('shortcuts-popover')], [true, false], 'first Esc');
    assert.equal(await focusedId(), 'btn-shortcuts');
    await page.waitForTimeout(450); // the app ignores a second Esc for 380 ms
    await page.keyboard.press('Escape');
    assert.deepEqual([await isOpen('settings-popover'), await isOpen('shortcuts-popover')], [false, false], 'second Esc');

    await page.goto(`${baseUrl}/?test=true`, { waitUntil: 'domcontentloaded' });
    await page.keyboard.press('q');
    await page.locator('#quick-tour-modal:not(.hidden)').waitFor({ state: 'visible' });
    for (const key of ['Tab', 'Shift+Tab']) {
      const visited: string[] = [];
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press(key);
        const inside = await page.evaluate(() => document.getElementById('quick-tour-modal')!.contains(document.activeElement));
        assert.ok(inside, `${key} ${i + 1} left the Quick Tour`);
        visited.push(await focusedId());
      }
      assert.ok(new Set(visited).size >= 3, `${key} goes through the controls: ${visited.join(', ')}`);
    }

    // Chapter Circle contract (M5, S2, S3, S4): arrow clicks, paused stepping, ring tap, focus hygiene, single circle
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/?episode=sailfish_invisible_sword&test=true`, { waitUntil: 'domcontentloaded' });
    await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });
    const countText = (): Promise<string> => page.evaluate(() => document.getElementById('chapter-circle-count')!.textContent!.trim());
    const paused = (): Promise<boolean> =>
      page.evaluate(() => document.getElementById('btn-play-pause')!.getAttribute('aria-label') === 'Play simulation');

    // Eight rapid Next clicks stop cleanly at 4/4 and keep focus on the dimmed Next button
    const btnNext = page.locator('#btn-chapter-next');
    const btnPrev = page.locator('#btn-chapter-prev');
    const clickArrow = async (btn: typeof btnNext, edge: 'top' | 'bottom'): Promise<void> => {
      const box = await btn.boundingBox();
      assert.ok(box, `Expected bounding box for ${edge} arrow`);
      const y = edge === 'top' ? box.y + 10 : box.y + box.height - 10;
      await page.mouse.click(box.x + box.width * 0.5, y);
    };
    for (let i = 0; i < 8; i++) await clickArrow(btnNext, 'bottom');
    assert.equal(await countText(), '4/4', '8 Next clicks clamp at 4/4');
    assert.equal(await btnNext.getAttribute('aria-disabled'), 'true');
    assert.equal(await focusedId(), 'btn-chapter-next', 'Focus stays on dimmed Next button');

    // Eight rapid Prev clicks stop cleanly at 1/4 and keep focus on the dimmed Prev button
    for (let i = 0; i < 8; i++) await clickArrow(btnPrev, 'top');
    assert.equal(await countText(), '1/4', '8 Prev clicks clamp at 1/4');
    assert.equal(await btnPrev.getAttribute('aria-disabled'), 'true');
    assert.equal(await focusedId(), 'btn-chapter-prev', 'Focus stays on dimmed Prev button');

    // Stepping while paused keeps simulation paused
    await page.locator('#btn-play-pause').click();
    assert.equal(await paused(), true);
    await clickArrow(btnNext, 'bottom');
    assert.deepEqual([await countText(), await paused()], ['2/4', true], 'Next while paused stays paused');
    await clickArrow(btnPrev, 'top');
    assert.deepEqual([await countText(), await paused()], ['1/4', true], 'Prev while paused stays paused');
    await page.locator('#btn-play-pause').click();

    // Tapping the center ring peeks the chapter title toast
    await page.evaluate(() => document.getElementById('chapter-toast')!.classList.remove('is-visible'));
    await page.locator('#chapter-circle-ring').click();
    await page.locator('#chapter-toast.is-visible').waitFor({ state: 'visible' });

    // Story Panel button keeps focus across both toggles
    const btnPanel = page.locator('#btn-story-panel');
    await btnPanel.click();
    assert.equal(await focusedId(), 'btn-story-panel', 'Focus stays on Story Panel button when turning on');
    await btnPanel.click();
    assert.equal(await focusedId(), 'btn-story-panel', 'Focus stays on Story Panel button when turning off');

    // Single-circle invariant: never > 1 circle, hidden in Cinema Mode and during active voice Q&A
    assert.equal(await page.locator('#chapter-circle').count(), 1);
    const circleHidden = (): Promise<boolean> =>
      page.evaluate(() => {
        const cs = getComputedStyle(document.getElementById('chapter-circle')!);
        return cs.visibility === 'hidden' || parseFloat(cs.opacity) <= 0.05;
      });
    await page.keyboard.press('h');
    await page.waitForTimeout(350);
    assert.equal(await circleHidden(), true, 'Chapter circle hides in Cinema Mode');
    await page.keyboard.press('h');
    await page.waitForTimeout(350);
    await page.evaluate(() => document.getElementById('story-card')!.classList.add('is-voice-active'));
    assert.equal(await circleHidden(), true, 'Chapter circle hides during active voice Q&A');
    await page.evaluate(() => document.getElementById('story-card')!.classList.remove('is-voice-active'));

    // Upright phone checks: S2 unobstructed tap height (panel off), S3 icon width & S4 arrow symmetry (panel on)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseUrl}/?episode=gannet_plunge_dive&chapter=2&test=true`, { waitUntil: 'domcontentloaded' });
    await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });
    const panelOffTapHeights = await page.evaluate(() => {
      const prev = document.getElementById('btn-chapter-prev')!.getBoundingClientRect();
      const ring = document.getElementById('chapter-circle-ring')!.getBoundingClientRect();
      const next = document.getElementById('btn-chapter-next')!.getBoundingClientRect();
      return { prevFree: ring.top - prev.top, nextFree: next.bottom - ring.bottom };
    });
    assert.ok(panelOffTapHeights.prevFree >= 42, `Prev unobstructed tap height >= 42 px, got ${panelOffTapHeights.prevFree}`);
    assert.ok(panelOffTapHeights.nextFree >= 42, `Next unobstructed tap height >= 42 px, got ${panelOffTapHeights.nextFree}`);

    await btnPanel.click();
    const phonePanelMetrics = await page.evaluate(() => {
      const card = document.getElementById('story-card')!.getBoundingClientRect();
      const prevArrow = document.querySelector('#btn-chapter-prev .chapter-circle-arrow')!.getBoundingClientRect();
      const nextArrow = document.querySelector('#btn-chapter-next .chapter-circle-arrow')!.getBoundingClientRect();
      const icon = document.querySelector('.story-icon')!.getBoundingClientRect();
      return {
        topGap: prevArrow.top - card.top,
        bottomGap: card.bottom - nextArrow.bottom,
        iconWidth: icon.width,
      };
    });
    assert.ok(
      Math.abs(phonePanelMetrics.topGap - phonePanelMetrics.bottomGap) <= 2,
      `Phone arrow gaps must be symmetric (<= 2 px diff), got ${JSON.stringify(phonePanelMetrics)}`
    );
    assert.ok(phonePanelMetrics.iconWidth <= 24, `Phone story icon box must be <= 24 px wide, got ${phonePanelMetrics.iconWidth}`);

    session.assertClean('[interaction] keyboard-focus');
  } finally {
    await context.close();
  }
}
