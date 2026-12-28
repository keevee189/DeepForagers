import assert from 'node:assert/strict';
import type { BrowserContext, Page } from 'playwright';

interface ContractSession {
  context: BrowserContext;
  page: Page;
  assertClean: (contextLabel: string) => void;
}

/**
 * Contract test for `atlas-view-shortcuts`: `A`, `D` and `I` switch the landing view, a real switch closes the small
 * popups and keeps the focus visible, the key of the open view does nothing, and blocking windows stay untouched.
 */
export async function assertViewShortcutsContract(
  createSession: () => Promise<ContractSession>,
  baseUrl: string
): Promise<void> {
  const session = await createSession();
  const { page, context } = session;
  const state = () =>
    page.evaluate(() => {
      const visible = (id: string): boolean => !document.getElementById(id)!.classList.contains('hidden');
      return {
        view: document.querySelector<HTMLElement>('.atlas-toggle-btn[aria-pressed="true"]')!.dataset.view,
        panels: ['atlas-map-wrap', 'atlas-depth-wrap', 'atlas-list-view'].filter(visible),
        card: visible('atlas-preview-card'),
        menu: visible('landing-explorer-popover'),
        shortcuts: document.getElementById('shortcuts-popover')!.matches(':popover-open'),
        focus: document.activeElement!.id,
        focusHidden: document.activeElement!.closest('.hidden') !== null,
      };
    });
  const pressAndCheck = async (key: string, expected: Partial<Awaited<ReturnType<typeof state>>>, label: string): Promise<void> => {
    await page.keyboard.press(key);
    const now = await state();
    assert.deepEqual(now, { ...now, ...expected }, `${key}: ${label}`);
    assert.equal(now.focusHidden, false, `${key}: focus is not in a hidden panel (${label})`);
  };

  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/?test=true`, { waitUntil: 'domcontentloaded' });
    await page.locator('.atlas-pin').first().waitFor({ state: 'visible' });
    const historyLength = await page.evaluate(() => history.length);

    await pressAndCheck('d', { view: 'depth', panels: ['atlas-depth-wrap'] }, 'from the map');
    await pressAndCheck('i', { view: 'list', panels: ['atlas-list-view'] }, 'from Depth');
    await pressAndCheck('a', { view: 'atlas', panels: ['atlas-map-wrap'] }, 'from the Index');

    // A pin with its card: `A` keeps both, `I` closes the card and moves the focus off the hidden map.
    await page.keyboard.press('ArrowRight');
    await page.locator('#atlas-preview-card:not(.hidden)').waitFor({ state: 'visible' });
    const before = await state();
    await pressAndCheck('a', before, 'the open view stays as it is');
    await pressAndCheck('i', { view: 'list', card: false, focus: 'btn-view-list' }, 'with a card open');
    await pressAndCheck('d', { view: 'depth' }, 'back to Depth');

    // The mouse rests on a pin: the hidden pin must not close the card that Depth opens by itself.
    await pressAndCheck('a', { view: 'atlas' }, 'before the mouse test');
    const pin = (await page.locator('.atlas-pin').first().boundingBox())!;
    await page.mouse.move(pin.x + pin.width / 2 - 30, pin.y + pin.height / 2, { steps: 3 });
    await page.mouse.move(pin.x + pin.width / 2, pin.y + pin.height / 2, { steps: 3 });
    await page.locator('#atlas-preview-card:not(.hidden)').waitFor({ state: 'visible' });
    await pressAndCheck('d', { view: 'depth', card: true }, 'Depth opens its starting animal');
    await page.waitForTimeout(400); // the map closes its card 180 ms after the mouse leaves a pin
    assert.equal((await state()).card, true, 'the card of the starting animal stays open');

    await page.locator('#btn-landing-explorer').click();
    await pressAndCheck('d', { view: 'depth', menu: true }, 'the open view keeps the menu');
    await pressAndCheck('i', { view: 'list', menu: false }, 'a switch closes the menu');

    await page.keyboard.press('?');
    await pressAndCheck('i', { view: 'list', shortcuts: true }, 'the open view keeps Shortcuts');
    await pressAndCheck('a', { view: 'atlas', shortcuts: false }, 'a switch closes Shortcuts');

    // Focus inside the native `?` popover (with nothing previously focused) must return to the new view button.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('?');
    await page.locator('#shortcuts-popover:popover-open').waitFor({ state: 'visible' });
    await page.locator('#btn-close-shortcuts').focus();
    await pressAndCheck('d', { view: 'depth', shortcuts: false, focus: 'btn-view-depth' }, 'closing Shortcuts from its close button returns focus');
    await pressAndCheck('a', { view: 'atlas' }, 'back to Atlas');

    // Typing goes into the search, and the search survives a switch.
    await page.locator('#atlas-search-input').click();
    await page.keyboard.type('diadi');
    assert.equal((await state()).view, 'atlas', 'typing does not switch');
    await page.locator('#btn-view-depth').click();
    await pressAndCheck('i', { view: 'list' }, 'with a search');
    assert.equal(await page.locator('#atlas-search-input').inputValue(), 'diadi');
    await pressAndCheck('a', { view: 'atlas' }, 'back');

    for (const [key, modal] of [['p', '#passport-modal'], ['q', '#quick-tour-modal']] as const) {
      await page.keyboard.press(key);
      await page.locator(`${modal}:not(.hidden)`).waitFor({ state: 'visible' });
      await page.keyboard.press('d');
      assert.equal((await state()).view, 'atlas', `${modal} protects the view`);
      await page.keyboard.press('Escape');
      await page.locator(modal).waitFor({ state: 'hidden' });
      await page.waitForTimeout(450); // the app ignores a second Esc for 380 ms
    }
    assert.equal(await page.evaluate(() => history.length), historyLength, 'no history entries');

    // A sideways phone is low: the whole Shortcuts list still fits without scrolling.
    await page.setViewportSize({ width: 844, height: 390 });
    await page.keyboard.press('?');
    const list = await page.evaluate(() => {
      const el = document.getElementById('shortcuts-popover')!;
      return { open: el.matches(':popover-open'), hiddenPx: el.scrollHeight - el.clientHeight };
    });
    assert.deepEqual(list, { open: true, hiddenPx: 0 }, 'Shortcuts list on a sideways phone');
    session.assertClean('[interaction] view-shortcuts');
  } finally {
    await context.close();
  }
}
