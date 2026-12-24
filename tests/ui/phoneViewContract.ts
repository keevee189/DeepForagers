import assert from 'node:assert/strict';
import type { BrowserContext, Page } from 'playwright';

interface ContractSession {
  context: BrowserContext;
  page: Page;
  assertClean: (contextLabel: string) => void;
}

/**
 * Contract test for `phone-view`: on a phone the Story Panel starts hidden and has its own saved choice, and the
 * manta's numbers and close-up open and shrink through real buttons, by touch and by keyboard.
 */
export async function assertPhoneViewContract(
  createSession: (viewport?: { width: number; height: number }) => Promise<ContractSession>,
  baseUrl: string
): Promise<void> {
  const session = await createSession({ width: 390, height: 844 });
  const { page, context } = session;
  const isOff = (): Promise<boolean> =>
    page.evaluate(() => document.getElementById('app')?.classList.contains('story-panel-off') ?? false);
  const ready = (): Promise<void> => page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });
  const card = page.locator('#btn-scene-card');
  const lens = page.locator('#btn-scene-lens');
  const expanded = async (value: 'true' | 'false', which = card): Promise<void> => {
    const id = await which.getAttribute('id');
    await page.waitForFunction(([i, v]) => document.getElementById(i!)?.getAttribute('aria-expanded') === v, [id, value]);
  };
  try {
    await page.goto(`${baseUrl}/?episode=manta_ricochet&test=true`, { waitUntil: 'domcontentloaded' });
    await ready();
    assert.equal(await isOff(), true, 'The Story Panel starts hidden on a phone');

    // The numbers card: a click opens it without the animal's fact card, a second one shrinks it, Esc too.
    await card.click();
    await expanded('true');
    assert.equal(await page.locator('#fact-popup').isVisible(), false, 'A tap on the card opens no fact card');
    await card.click();
    await expanded('false');
    await card.focus();
    await page.keyboard.press('Enter');
    await expanded('true');
    const url = page.url();
    await page.keyboard.press('Escape');
    await expanded('false');
    assert.equal(page.url().split('&t=')[0], url.split('&t=')[0], 'Esc shrinks the card and stays in the story');
    assert.equal(await card.evaluate((el) => el === document.activeElement), true, 'Focus stays on the button');

    // Chapter 3 opens the close-up by itself; the numbers make room for it, and focus moves along.
    assert.equal(await lens.isVisible(), false, 'No icon before the close-up was shown');
    await page.keyboard.press('3');
    await lens.waitFor({ state: 'visible', timeout: 15_000 });
    await expanded('true', lens);
    assert.equal(await card.isVisible(), false, 'Only one big panel at a time');
    await lens.click();
    await expanded('false', lens);
    const icon = await lens.boundingBox();
    assert.ok(icon && icon.width >= 44 && icon.height >= 44, `Icon is large enough to tap: ${JSON.stringify(icon)}`);

    // The panel's choice belongs to the phone: turning keeps it, a larger window has its own, a reload remembers it.
    await page.keyboard.press('b');
    assert.equal(await isOff(), false);
    await page.setViewportSize({ width: 844, height: 390 });
    assert.equal(await isOff(), false, 'Turning the phone keeps the choice');
    assert.deepEqual([await card.isVisible(), await lens.isVisible()], [false, false], 'No buttons on a sideways phone');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.keyboard.press('b');
    await page.setViewportSize({ width: 1280, height: 800 });
    assert.equal(await isOff(), false, 'Desktop keeps its own choice');
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await isOff(), true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await ready();
    assert.equal(await isOff(), true);

    // Other stories, and the map, have no such buttons.
    await page.goto(`${baseUrl}/?episode=brinicle&test=true`, { waitUntil: 'domcontentloaded' });
    await ready();
    assert.deepEqual([await card.isVisible(), await lens.isVisible()], [false, false]);
    session.assertClean('[interaction] phone-view');
  } finally {
    await context.close();
  }
}
