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
    session.assertClean('[interaction] keyboard-focus');
  } finally {
    await context.close();
  }
}
