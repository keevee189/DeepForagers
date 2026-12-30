import assert from 'node:assert/strict';
import type { BrowserContext, Page } from 'playwright';

interface ContractSession {
  context: BrowserContext;
  page: Page;
  assertClean: (contextLabel: string) => void;
}

/**
 * Essential contract test for `story-panel-toggle`:
 * on/off, holding Kame opens and closes the conversation panel, remembered after a reload.
 */
export async function assertStoryPanelEssentialContract(
  createSession: () => Promise<ContractSession>,
  baseUrl: string
): Promise<void> {
  const session = await createSession();
  const { page, context } = session;
  const isOff = (): Promise<boolean> =>
    page.evaluate(() => document.getElementById('app')?.classList.contains('story-panel-off') ?? false);
  const toggle = async (): Promise<void> => {
    await page.locator('#btn-story-panel').click();
  };
  const kameBox = async (): Promise<{ x: number; y: number; width: number; height: number }> => {
    const box = await page.locator('#kame-dock-wrap').boundingBox();
    assert.ok(box, 'Expected Kame to be on screen');
    return box;
  };
  try {
    await context.addInitScript(() => window.localStorage.setItem('deepforagers.voiceQaEnabled', 'true'));
    await page.goto(`${baseUrl}/?episode=brinicle&test=true&mockVoice=1`, { waitUntil: 'domcontentloaded' });
    await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });
    assert.equal(await isOff(), true, 'Story Panel must be hidden by default');

    await toggle();
    assert.equal(await isOff(), false, 'Top-bar button turns the Story Panel on');
    await toggle();
    assert.equal(await isOff(), true, 'Top-bar button turns the Story Panel off');

    const home = await kameBox();
    await page.mouse.move(home.x + home.width / 2, home.y + home.height / 2);
    await page.mouse.down();
    await page.locator('#voice-qa-panel').waitFor({ state: 'visible' });
    await page.mouse.up();
    await page.mouse.down();
    await page.mouse.up();
    await page.locator('#voice-qa-panel').waitFor({ state: 'hidden' });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });
    assert.equal(await isOff(), true, 'The choice must survive a reload (off)');

    await page.keyboard.press('b');
    assert.equal(await isOff(), false, 'B turns the panel back on');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });
    assert.equal(await isOff(), false, 'The non-default ON choice must survive a reload');
    session.assertClean('[interaction] story-panel-toggle');
  } finally {
    await context.close();
  }
}

/**
 * Exhaustive contract test for `story-panel-toggle`:
 * switch off → chapter title beside Kame → hold Kame → conversation ends → reload stays off → switch on.
 * Kame must not move from the tap through the end of the conversation.
 */
export async function assertStoryPanelContract(
  createSession: () => Promise<ContractSession>,
  baseUrl: string
): Promise<void> {
  const session = await createSession();
  const { page, context } = session;
  const isOff = (): Promise<boolean> =>
    page.evaluate(() => document.getElementById('app')?.classList.contains('story-panel-off') ?? false);
  const toggle = async (): Promise<void> => {
    await page.locator('#btn-story-panel').click();
  };
  const kameBox = async (): Promise<{ x: number; y: number; width: number; height: number }> => {
    const box = await page.locator('#kame-dock-wrap').boundingBox();
    assert.ok(box, 'Expected Kame to be on screen');
    return box;
  };
  try {
    await context.addInitScript(() => window.localStorage.setItem('deepforagers.voiceQaEnabled', 'true'));
    await page.goto(`${baseUrl}/?episode=brinicle&test=true&mockVoice=1`, { waitUntil: 'domcontentloaded' });
    await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });
    assert.equal(await isOff(), true, 'Story Panel must be hidden by default');

    await toggle();
    assert.equal(await isOff(), false, 'Top-bar button turns the Story Panel on');
    const initialCard = await page.locator('#story-card').boundingBox();
    assert.ok(initialCard && initialCard.width > 900 && initialCard.height > 80, `Expected the full panel when on, got ${JSON.stringify(initialCard)}`);

    await toggle();
    assert.equal(await isOff(), true);
    const home = await kameBox();
    assert.deepEqual([home.x + home.width, home.y + home.height], [1264, 740], 'Kame sits 16 px from the right, centered on the conversation panel');

    // A chapter change shows its title to the right of the chapter circle.
    await page.keyboard.press('2');
    await page.locator('#chapter-toast.is-visible').waitFor({ state: 'visible' });
    await page.waitForTimeout(300);
    const title = await page.locator('#chapter-toast').boundingBox();
    const circle = await page.locator('#chapter-circle').boundingBox();
    assert.ok(title && circle);
    assert.ok(title.x >= circle.x + circle.width, `Expected title right of chapter circle, got toast=${JSON.stringify(title)} circle=${JSON.stringify(circle)}`);

    // Hold Kame: the conversation panel opens to its left, then closes when tapped off.
    await page.mouse.move(home.x + home.width / 2, home.y + home.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#voice-qa-panel').isVisible(), false, 'No panel before voice starts');
    await page.locator('#voice-qa-panel').waitFor({ state: 'visible' });
    await page.mouse.up();
    const panel = await page.locator('#voice-qa-panel').boundingBox();
    assert.ok(panel);
    assert.ok(Math.abs(home.x - (panel.x + panel.width) - 12) <= 1, `Panel gap, got ${JSON.stringify(panel)}`);
    assert.ok(Math.abs(panel.y + panel.height / 2 - (home.y + home.height / 2)) <= 1, 'Panel and Kame share a center line');
    assert.ok(Math.abs(panel.width - (home.x - 12 - 16) * 0.8) <= 1, 'Panel takes 80% of the free width');
    assert.deepEqual(await kameBox(), home, 'Kame must not move during a conversation');
    const borderIn = (state: string): Promise<string> =>
      page.evaluate((s) => {
        const card = document.querySelector<HTMLElement>('.story-card')!;
        const el = document.getElementById('voice-qa-panel')!;
        const before = card.dataset.voiceState;
        el.style.transition = 'none';
        card.dataset.voiceState = s;
        const css = getComputedStyle(el);
        const seen = `${css.borderTopStyle} ${css.borderTopColor}`;
        card.dataset.voiceState = before;
        el.style.transition = '';
        return seen;
      }, state);
    assert.equal(await borderIn('listening'), 'dashed rgba(255, 255, 255, 0.34)', 'Dashed border while Kame listens');
    assert.equal(await borderIn('answering'), 'dashed rgba(0, 0, 0, 0)', 'No border while Kame answers');
    await page.mouse.down();
    await page.mouse.up();
    await page.locator('#voice-qa-panel').waitFor({ state: 'hidden' });
    assert.deepEqual(await kameBox(), home, 'Kame must not move when a conversation ends');

    // Phones: the conversation panel sits where the voice-limit icon is, so the icon hides until the talk ends.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => document.getElementById('story-voice-limit-msg')!.classList.remove('hidden'));
    const limitIcon = page.locator('#story-voice-limit-msg');
    assert.equal(await limitIcon.isVisible(), true, 'Limit icon shows before a talk');
    await page.evaluate(() => document.getElementById('story-card')!.classList.add('is-voice-active'));
    assert.equal(await limitIcon.isVisible(), false, 'Limit icon must not sit under the conversation panel');
    await page.evaluate(() => document.getElementById('story-card')!.classList.remove('is-voice-active'));
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });
    assert.equal(await isOff(), true, 'The choice must survive a reload');
    await page.keyboard.press('b');
    assert.equal(await isOff(), false, 'B turns the panel back on');
    const card = await page.locator('#story-card').boundingBox();
    assert.ok(card && card.width > 900 && card.height > 80, `Expected the full panel back, got ${JSON.stringify(card)}`);
    session.assertClean('[interaction] story-panel-toggle');
  } finally {
    await context.close();
  }
}

/**
 * Contract test for `gannet-landscape-telemetry-overlap`: on a landscape phone the conversation panel opens
 * left of the story side card (the widest starts 168 px from the right edge).
 */
export async function assertLandscapeVoicePanelContract(
  createSession: () => Promise<ContractSession>,
  baseUrl: string
): Promise<void> {
  const session = await createSession();
  const { page, context } = session;
  try {
    await page.setViewportSize({ width: 844, height: 390 });
    await context.addInitScript(() => window.localStorage.setItem('deepforagers.voiceQaEnabled', 'true'));
    await page.goto(`${baseUrl}/?episode=gannet_plunge_dive&test=true&mockVoice=1`, { waitUntil: 'domcontentloaded' });
    await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });
    await page.keyboard.down('k');
    await page.locator('#voice-qa-panel').waitFor({ state: 'visible' });
    for (const [width, height] of [[844, 390], [667, 375], [568, 320]] as const) {
      await page.setViewportSize({ width, height });
      const panel = await page.locator('#voice-qa-panel').boundingBox();
      assert.ok(panel);
      const seen = `${width}x${height}: ${JSON.stringify(panel)}`;
      assert.ok(panel.x + panel.width <= width - 168 - 8 + 0.5, `Panel must clear the side card, ${seen}`);
      assert.ok(panel.x >= 8, `Panel stays on screen, ${seen}`);
      assert.ok(panel.y >= 52 && panel.y + panel.height <= height - 72, `Panel stays between the top bar and Kame, ${seen}`);
    }
    await page.keyboard.up('k');

    // The panel grows when Kame answers: canvas labels must keep clear of its new size, not the size it opened at.
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(600);
    const before = await page.locator('#voice-qa-panel').boundingBox();
    await page.evaluate(() => {
      const w = window as unknown as { __labels: Array<{ x: number; y: number; at: number }> };
      w.__labels = [];
      const draw = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...rest): void {
        if (/^(♥|Lungs|Chest Airbags|Sealed Nostrils)/.test(text)) {
          const m = this.getTransform();
          w.__labels.push({ x, y: (m.d * y + m.f) / window.devicePixelRatio, at: performance.now() });
        }
        draw.call(this, text, x, y, ...rest);
      };
      document.getElementById('voice-qa-panel')!.style.minHeight = '236px';
    });
    await page.waitForTimeout(400);
    const grown = await page.locator('#voice-qa-panel').boundingBox();
    assert.ok(before && grown && grown.y < before.y - 40, 'The panel must have grown for this check');
    const under = await page.evaluate(
      ({ x, y, width, height }) =>
        (window as unknown as { __labels: Array<{ x: number; y: number; at: number }> }).__labels.filter(
          (l) => performance.now() - l.at < 150 && l.x > x && l.x < x + width && l.y > y && l.y < y + height
        ).length,
      grown
    );
    assert.equal(under, 0, 'No X-Ray label may sit under the grown panel');
    session.assertClean('[layout] landscape voice panel');
  } finally {
    await context.close();
  }
}
