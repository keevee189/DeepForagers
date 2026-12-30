import assert from 'node:assert/strict';
import type { BrowserContext, Page } from 'playwright';

interface ContractSession {
  context: BrowserContext;
  page: Page;
  assertClean: (contextLabel: string) => void;
}

/**
 * Essential contract test for `live-captions`:
 * on/off, Story Panel coupling, remembered after a reload, and the text moves on.
 */
export async function assertLiveCaptionsEssentialContract(
  createSession: () => Promise<ContractSession>,
  baseUrl: string
): Promise<void> {
  const session = await createSession();
  const { page, context } = session;

  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/?episode=brinicle&test=true`, { waitUntil: 'domcontentloaded' });
    await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });

    await page.keyboard.press(',');
    const ccBtn = page.locator('#btn-live-captions');
    await ccBtn.waitFor({ state: 'visible' });
    assert.equal(await ccBtn.isDisabled(), true, 'CC must start disabled while Story Panel is OFF');
    await page.locator('#btn-close-settings').click();
    await page.keyboard.press('b');
    await page.keyboard.press(',');
    await ccBtn.waitFor({ state: 'visible' });
    assert.equal(await ccBtn.isDisabled(), false, 'CC must be enabled while Story Panel is ON');
    assert.equal(await ccBtn.getAttribute('aria-checked'), 'true', 'CC must default to ON when panel opens');
    await ccBtn.click();
    assert.equal(await ccBtn.getAttribute('aria-checked'), 'false');
    await page.locator('#btn-close-settings').click();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });
    await page.keyboard.press(',');
    assert.equal(await page.locator('#btn-live-captions').getAttribute('aria-checked'), 'false', 'CC=false must persist');
    await page.locator('#btn-live-captions').click();
    assert.equal(await page.locator('#btn-live-captions').getAttribute('aria-checked'), 'true');
    await page.locator('#btn-close-settings').click();

    // The running app moves the caption along: with the voice off, a second piece of the same passage follows the first.
    await page.goto(`${baseUrl}/?episode=manta_ricochet&chapter=3&test=true`, { waitUntil: 'domcontentloaded' });
    await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });
    await page.keyboard.press(',');
    if ((await page.locator('#btn-narrator').getAttribute('aria-checked')) === 'true') await page.locator('#btn-narrator').click();
    await page.locator('#btn-close-settings').click();
    await page.keyboard.press('3');
    const shown = (): Promise<{ piece: string; passage: string }> =>
      page.evaluate(() => ({
        piece: document.getElementById('story-text')!.textContent ?? '',
        passage: document.getElementById('story-caption-full')!.textContent ?? '',
      }));
    await page.waitForFunction(() => document.getElementById('story-caption-full')!.textContent!.startsWith('How does it filter'));
    const first = await shown();
    assert.ok(first.piece !== '' && first.passage.startsWith(first.piece), `first piece: ${first.piece}`);
    await page.waitForFunction((piece) => document.getElementById('story-text')!.textContent !== piece, first.piece, { timeout: 20_000 });
    const second = await shown();
    assert.equal(second.passage, first.passage);
    assert.ok(second.passage.indexOf(second.piece) > 0, `second piece: ${second.piece}`);

    session.assertClean('[interaction] live-captions');
  } finally {
    await context.close();
  }
}

/**
 * Exhaustive contract test for `live-captions`:
 * - Default ON in Settings beside Documentary Voiceover
 * - Toggling OFF/ON updates `aria-checked` and persists across reload
 * - Turning Story Panel OFF disables `Live Captions (CC)` with "Needs Story Panel" note
 *   without overwriting the saved choice, and re-enables it when Story Panel turns back ON
 * - Live caption mode shows whole pieces of at most 2 lines in `#story-text` without growing `.story-card` at 1280×800 or 390×844
 */
export async function assertLiveCaptionsContract(
  createSession: () => Promise<ContractSession>,
  baseUrl: string
): Promise<void> {
  const session = await createSession();
  const { page, context } = session;

  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${baseUrl}/?episode=brinicle&test=true`, { waitUntil: 'domcontentloaded' });
    await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });

    // Open Settings: Story Panel starts hidden by default, so CC starts disabled with the note until enabled.
    await page.keyboard.press(',');
    const ccBtn = page.locator('#btn-live-captions');
    const ccNote = page.locator('#live-captions-note');
    await ccBtn.waitFor({ state: 'visible' });
    assert.equal(await ccBtn.isDisabled(), true, 'CC must start disabled while Story Panel is OFF');
    assert.equal(await ccBtn.getAttribute('aria-checked'), 'false', 'Effective CC must be false while panel is OFF');
    assert.equal(await ccNote.isVisible(), true, '"Needs Story Panel" note shows while panel is OFF');
    assert.equal((await ccNote.textContent())?.trim(), 'Needs Story Panel');

    // Turning Story Panel ON (top-bar button or B after closing Settings) enables CC with the default ON choice.
    await page.keyboard.press('Escape');
    await page.locator('#settings-popover').waitFor({ state: 'hidden' });
    await page.waitForTimeout(420);
    await page.keyboard.press('b');
    await page.keyboard.press(',');
    await ccBtn.waitFor({ state: 'visible' });
    assert.equal(await ccBtn.isDisabled(), false, 'CC must be enabled while Story Panel is ON');
    assert.equal(await ccBtn.getAttribute('aria-checked'), 'true', 'CC must default to ON when panel opens');
    assert.equal(await ccNote.isVisible(), false, '"Needs Story Panel" note stays hidden while panel is ON');
    assert.equal(await page.locator('#story-archive-count').isVisible(), false, 'Kame counter hides when CC is ON');
    assert.equal(await page.locator('#caption-indicator').isVisible(), true, 'Glowing CC pill shows when CC is ON');

    // Turning Story Panel OFF disables CC and shows the note without losing the saved ON choice.
    await page.keyboard.press('Escape');
    await page.locator('#settings-popover').waitFor({ state: 'hidden' });
    await page.waitForTimeout(420);
    await page.keyboard.press('b');
    await page.keyboard.press(',');
    await ccBtn.waitFor({ state: 'visible' });
    assert.equal(await ccBtn.isDisabled(), true, 'CC must be disabled when Story Panel is OFF');
    assert.equal(await ccBtn.getAttribute('aria-checked'), 'false', 'Effective CC must be false when panel is OFF');
    assert.equal(await ccNote.isVisible(), true, '"Needs Story Panel" note must show when panel is OFF');
    assert.equal((await ccNote.textContent())?.trim(), 'Needs Story Panel');

    // Turning Story Panel back ON restores the saved CC=true choice.
    await page.keyboard.press('Escape');
    await page.locator('#settings-popover').waitFor({ state: 'hidden' });
    await page.waitForTimeout(420);
    await page.keyboard.press('b');
    await page.keyboard.press(',');
    await ccBtn.waitFor({ state: 'visible' });
    assert.equal(await ccBtn.isDisabled(), false, 'CC must re-enable when Story Panel is ON');
    assert.equal(await ccBtn.getAttribute('aria-checked'), 'true', 'Saved CC=true must return with Story Panel');
    assert.equal(await ccNote.isVisible(), false);

    // Toggling CC OFF shows Kame counter and persists across reload.
    await ccBtn.click();
    assert.equal(await ccBtn.getAttribute('aria-checked'), 'false');
    assert.equal(await page.locator('#story-archive-count').isVisible(), true, 'Kame counter shows when CC is OFF');
    assert.equal(await page.locator('#caption-indicator').isVisible(), false, 'Glowing CC pill hides when CC is OFF');
    await page.locator('#btn-close-settings').click();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });
    await page.keyboard.press(',');
    assert.equal(await page.locator('#btn-live-captions').getAttribute('aria-checked'), 'false', 'CC=false must persist');
    await page.locator('#btn-live-captions').click();
    assert.equal(await page.locator('#btn-live-captions').getAttribute('aria-checked'), 'true');
    await page.locator('#btn-close-settings').click();

    // Check 2-line rolling cap and zero Story Dock height growth at desktop and phone viewports.
    const measureCaptionBox = async (viewport: { width: number; height: number }): Promise<void> => {
      await page.setViewportSize(viewport);
      await page.waitForTimeout(80);
      const before = await page.locator('#story-card').boundingBox();
      assert.ok(before, `Expected #story-card at ${viewport.width}x${viewport.height}`);

      const metrics = await page.evaluate(() => {
        const body = document.getElementById('story-body')!;
        const text = document.getElementById('story-text')!;
        const prevText = text.textContent;
        const prevBodyClass = body.className;
        const prevTextClass = text.className;

        body.classList.add('has-live-caption');
        text.classList.add('is-live-caption');
        text.textContent =
          'This is a long live documentary caption sentence designed to wrap well past two lines across both desktop and narrow mobile screens so we can confirm the Story Dock never grows vertically.';
        text.scrollTop = text.scrollHeight;

        const cs = getComputedStyle(text);
        const cardRect = document.getElementById('story-card')!.getBoundingClientRect();
        const textRect = text.getBoundingClientRect();
        const lineHeight = parseFloat(cs.lineHeight);
        const result = {
          cardHeight: cardRect.height,
          textHeight: textRect.height,
          lineHeight,
          overflow: cs.overflowY,
          scrollHeight: text.scrollHeight,
          clientHeight: text.clientHeight,
        };

        text.textContent = prevText;
        body.className = prevBodyClass;
        text.className = prevTextClass;
        text.scrollTop = 0;
        return result;
      });

      assert.equal(metrics.overflow, 'hidden', 'Live caption slot must clip overflow to 2 lines');
      assert.ok(
        metrics.textHeight <= metrics.lineHeight * 2 + 2,
        `Caption slot must be <= 2 lines at ${viewport.width}x${viewport.height}: ${JSON.stringify(metrics)}`
      );
      assert.ok(
        Math.abs(metrics.cardHeight - before.height) <= 2,
        `Story card must not grow at ${viewport.width}x${viewport.height}: before=${before.height}, after=${metrics.cardHeight}`
      );
    };

    await measureCaptionBox({ width: 1280, height: 800 });
    await measureCaptionBox({ width: 390, height: 844 });

    // Every piece of every passage fits two lines in the real font, at each phone and desktop width.
    for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 568 }, { width: 1280, height: 800 }]) {
      await page.setViewportSize(viewport);
      await page.waitForTimeout(80);
      const cut = await page.evaluate(async () => {
        const load = (path: string): Promise<any> => import(path);
        const { NARRATION_CUES } = await load('/dist/narrator.js');
        const { splitCaption } = await load('/dist/ui/captionPieces.js');
        const { measureCaptionSpace } = await load('/dist/ui/controllers/hud.js');
        const text = document.getElementById('story-text')!;
        const shown = text.textContent;
        const cutPieces: string[] = [];
        for (const cue of Object.values(NARRATION_CUES) as { text: string }[]) {
          for (const piece of splitCaption(cue.text, measureCaptionSpace(text))) {
            text.textContent = piece.text.trimEnd();
            if (text.scrollHeight > text.clientHeight + 1) cutPieces.push(piece.text);
          }
        }
        text.textContent = shown;
        return cutPieces;
      });
      assert.deepEqual(cut, [], `Caption pieces cut off at ${viewport.width}x${viewport.height}`);
    }

    // The running app moves the caption along: with the voice off, a second piece of the same passage follows the first.
    await page.goto(`${baseUrl}/?episode=manta_ricochet&chapter=3&test=true`, { waitUntil: 'domcontentloaded' });
    await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });
    await page.keyboard.press(',');
    if ((await page.locator('#btn-narrator').getAttribute('aria-checked')) === 'true') await page.locator('#btn-narrator').click();
    await page.locator('#btn-close-settings').click();
    await page.keyboard.press('3');
    const shown = (): Promise<{ piece: string; passage: string }> =>
      page.evaluate(() => ({
        piece: document.getElementById('story-text')!.textContent ?? '',
        passage: document.getElementById('story-caption-full')!.textContent ?? '',
      }));
    await page.waitForFunction(() => document.getElementById('story-caption-full')!.textContent!.startsWith('How does it filter'));
    const first = await shown();
    assert.ok(first.piece !== '' && first.passage.startsWith(first.piece), `first piece: ${first.piece}`);
    await page.waitForFunction((piece) => document.getElementById('story-text')!.textContent !== piece, first.piece, { timeout: 20_000 });
    const second = await shown();
    assert.equal(second.passage, first.passage);
    assert.ok(second.passage.indexOf(second.piece) > 0, `second piece: ${second.piece}`);

    session.assertClean('[interaction] live-captions');
  } finally {
    await context.close();
  }
}
