import assert from 'node:assert/strict';
import type { BrowserContext, Page } from 'playwright';
import { settled } from './depthColumnContract.js';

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
  /** The app hears of a new size one frame later: wait for it before the next key or check. */
  const resize = async (size: { width: number; height: number }): Promise<void> => {
    await page.setViewportSize(size);
    await settled(page);
  };
  const card = page.locator('#btn-scene-card');
  const lens = page.locator('#btn-scene-lens');
  const expanded = async (value: 'true' | 'false', which = card): Promise<void> => {
    const id = await which.getAttribute('id');
    await page.waitForFunction(([i, v]) => document.getElementById(i!)?.getAttribute('aria-expanded') === v, [id, value]);
  };
  /** Canvas texts drawn during half a second. */
  const texts = (): Promise<string[]> =>
    page.evaluate(async () => {
      const seen = new Set<string>();
      const draw = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (text, ...rest): void {
        seen.add(text);
        draw.call(this, text, ...rest);
      };
      await new Promise((done) => setTimeout(done, 500));
      CanvasRenderingContext2D.prototype.fillText = draw;
      return [...seen];
    });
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
    await resize({ width: 844, height: 390 });
    assert.equal(await isOff(), false, 'Turning the phone keeps the choice');
    // No buttons on a sideways phone (they go with the next drawn frame)
    await card.waitFor({ state: 'hidden' });
    await lens.waitFor({ state: 'hidden' });
    await resize({ width: 390, height: 844 });
    await page.keyboard.press('b');
    await resize({ width: 1280, height: 800 });
    assert.equal(await isOff(), true, 'Desktop keeps its own default-off choice');
    await page.keyboard.press('b');
    assert.equal(await isOff(), false, 'Desktop turns on independently');
    await resize({ width: 390, height: 844 });
    assert.equal(await isOff(), true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await ready();
    assert.equal(await isOff(), true);

    // Another story: its small card glows at first, a tap opens the full one, and Esc shrinks it.
    await page.goto(`${baseUrl}/?episode=mantis_shrimp_strike&test=true`, { waitUntil: 'domcontentloaded' });
    await ready();
    await card.waitFor({ state: 'visible' });
    const glow = (): Promise<string> => card.evaluate((el) => getComputedStyle(el).animationName);
    assert.equal(await glow(), 'scene-panel-hint', 'The card glows when the story starts');
    const small = await card.boundingBox();
    assert.ok(small && small.y === 120 && small.height >= 44 && small.x + small.width === 390 - 14, `Small card: ${JSON.stringify(small)}`);
    // Untapped, turned away and back: it glowed once, so not again.
    await resize({ width: 844, height: 390 });
    await card.waitFor({ state: 'hidden' });
    await resize({ width: 390, height: 844 });
    await card.waitFor({ state: 'visible' });
    assert.equal(await glow(), 'none', 'An untapped card does not glow again after turning the phone');
    await card.focus();
    await page.keyboard.press('Space');
    await expanded('true');
    assert.equal(await page.locator('#btn-play-pause').getAttribute('aria-label'), 'Pause simulation', 'Space on the card opens it and pauses nothing');
    const full = await card.boundingBox();
    assert.ok(full && full.y === 120 && full.height > small.height && full.x + full.width === 390 - 14, `Full card: ${JSON.stringify(full)}`);
    await resize({ width: 844, height: 390 });
    await card.waitFor({ state: 'hidden' });
    await resize({ width: 390, height: 844 });
    await expanded('true');
    await page.keyboard.press('Escape');
    await expanded('false');

    // The small card says nothing that the full one words differently: compare the label with the painted texts.
    for (const [id, chapter] of [
      ['gannet_plunge_dive', 2], ['electric_ray_battery', 2], ['octopus_long_watch', 2], ['humboldt_squid_double_life', 2],
      ['coral_spawning', 2], ['dolphin_mud_ring', 2], ['cuttlefish_hypnosis', 1], ['cuttlefish_hypnosis', 3], ['mantis_shrimp_strike', 3],
      ['iguana_cold_dive', 2], ['swordfish_bullet_time', 2], ['sailfish_invisible_sword', 3], ['larvacean_mucus_palace', 4],
    ] as const) {
      await page.goto(`${baseUrl}/?episode=${id}&chapter=${chapter}&xray=0&test=true`, { waitUntil: 'domcontentloaded' });
      await ready();
      await card.waitFor({ state: 'visible' });
      await page.keyboard.press('Space');
      await card.click();
      await expanded('true');
      const words = ((await card.getAttribute('aria-label')) ?? '').split(': ')[1]!.toLowerCase();
      const painted = (await texts()).join(' ').toLowerCase();
      const missing = words.split(/,? /).filter((word) => !painted.includes(word));
      assert.deepEqual(missing, [], `${id} ch ${chapter}: "${words}" is in the full card`);
    }

    // Sideways: no dive readouts, a smaller Kame, and the side card only with X-Ray on.
    await resize({ width: 844, height: 390 });
    await page.goto(`${baseUrl}/?episode=gannet_plunge_dive&xray=0&test=true`, { waitUntil: 'domcontentloaded' });
    await ready();
    assert.equal(await page.locator('#mobile-telemetry-bar').isVisible(), false, 'No dive readouts on a sideways phone');
    const kame = await page.locator('#btn-story-archive').boundingBox();
    assert.ok(kame && kame.width === 44 && kame.x + kame.width <= 844 - 12, `Small Kame at the right: ${JSON.stringify(kame)}`);
    await page.waitForTimeout(900);
    assert.equal((await texts()).includes('BALLISTIC TELEMETRY'), false, 'No side card without X-Ray');
    await page.keyboard.press('x');
    await page.waitForTimeout(900);
    const withXray = await texts();
    assert.ok(withXray.includes('BALLISTIC TELEMETRY') && withXray.includes('♥ Heart'), 'X-Ray brings the side card, with the heart rate');
    assert.equal(withXray.some((t) => t.startsWith('♥') && t.endsWith('bpm')), false, 'The heart has no second label');

    // Turning the phone moves the story to the new middle.
    await page.goto(`${baseUrl}/?episode=barreleye_thief&test=true`, { waitUntil: 'domcontentloaded' });
    await ready();
    await resize({ width: 390, height: 844 });
    assert.equal(await page.locator('#mobile-telemetry-bar').isVisible(), true, 'Upright phones keep the readouts');

    // Stories without a side card, and the map, have no such buttons.
    await page.goto(`${baseUrl}/?episode=brinicle&test=true`, { waitUntil: 'domcontentloaded' });
    await ready();
    assert.deepEqual([await card.isVisible(), await lens.isVisible()], [false, false]);

    // phone-fixes §2: height changes (844 -> 790 -> 844) keep visible story panel, Kame and timeline inside #app
    await page.goto(`${baseUrl}/?episode=gannet_plunge_dive&test=true`, { waitUntil: 'domcontentloaded' });
    await ready();
    if (await isOff()) await page.keyboard.press('b');
    assert.equal(await isOff(), false, 'Story panel is ON for the height-change check');
    for (const h of [844, 790, 844] as const) {
      await resize({ width: 390, height: h });
      const bounds = await page.evaluate(() => {
        const app = document.getElementById('app')!.getBoundingClientRect();
        const dock = document.querySelector('.story-dock')?.getBoundingClientRect() ?? null;
        const cardEl = document.querySelector('.story-card')?.getBoundingClientRect() ?? null;
        const kame = document.getElementById('btn-story-archive')?.getBoundingClientRect() ?? null;
        const rail = document.querySelector('.episode-progress-rail')?.getBoundingClientRect() ?? null;
        return {
          appBottom: app.bottom,
          innerH: window.innerHeight,
          dockH: dock?.height ?? 0,
          dockBottom: dock?.bottom ?? 0,
          cardH: cardEl?.height ?? 0,
          cardBottom: cardEl?.bottom ?? 0,
          kameH: kame?.height ?? 0,
          kameBottom: kame?.bottom ?? 0,
          railH: rail?.height ?? 0,
          railBottom: rail?.bottom ?? 0,
        };
      });
      assert.ok(bounds.dockH > 0, `h=${h}: .story-dock must be visible (height=${bounds.dockH})`);
      assert.ok(bounds.cardH > 0, `h=${h}: .story-card must be visible (height=${bounds.cardH})`);
      assert.ok(bounds.kameH > 0, `h=${h}: Kame must be visible (height=${bounds.kameH})`);
      assert.ok(bounds.railH > 0, `h=${h}: timeline must be visible (height=${bounds.railH})`);
      assert.ok(bounds.appBottom <= bounds.innerH + 0.5, `h=${h}: #app bottom ${bounds.appBottom} > ${bounds.innerH}`);
      assert.ok(bounds.dockBottom <= bounds.innerH + 0.5, `h=${h}: .story-dock bottom ${bounds.dockBottom} > ${bounds.innerH}`);
      assert.ok(bounds.cardBottom <= bounds.innerH + 0.5, `h=${h}: .story-card bottom ${bounds.cardBottom} > ${bounds.innerH}`);
      assert.ok(bounds.kameBottom <= bounds.innerH + 0.5, `h=${h}: Kame bottom ${bounds.kameBottom} > ${bounds.innerH}`);
      assert.ok(bounds.railBottom <= bounds.innerH + 0.5, `h=${h}: timeline bottom ${bounds.railBottom} > ${bounds.innerH}`);
    }
    session.assertClean('[interaction] phone-view');
  } finally {
    await context.close();
  }
}
