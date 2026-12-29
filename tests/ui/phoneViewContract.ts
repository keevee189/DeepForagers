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
    await assertAppAbovePhoneBarContract(page, baseUrl);
    session.assertClean('[interaction] phone-view');
  } finally {
    await context.close();
  }
}

/**
 * Contract test for `app-above-phone-bar`: simulates Android's bottom system bar via CDP
 * `Emulation.setSafeAreaInsetsOverride` across phone & tablet sizes, verifying `#app`,
 * canvas, Story Panel, Kame, timeline, modals/popovers, strip colour in light/dark mode,
 * live bar-height changes without chapter reset, and animal tap hit-testing.
 */
async function assertAppAbovePhoneBarContract(page: Page, baseUrl: string): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  const setBar = async (bottom: number): Promise<void> => {
    await cdp.send('Emulation.setSafeAreaInsetsOverride', {
      insets: { bottom, top: 0, left: 0, right: 0 },
    });
    await settled(page);
  };
  const ready = (): Promise<void> => page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible' });
  const resize = async (width: number, height: number): Promise<void> => {
    await page.setViewportSize({ width, height });
    await settled(page);
  };
  const sampleStripColors = async (width: number, height: number, bar: number): Promise<string[]> => {
    const buf = await page.screenshot({
      clip: { x: 0, y: height - bar + 1, width, height: Math.max(1, bar - 2) },
    });
    const dataUrl = `data:image/png;base64,${buf.toString('base64')}`;
    return page.evaluate(async (url) => {
      const res = await fetch(url);
      const bmp = await createImageBitmap(await res.blob());
      const c = new OffscreenCanvas(bmp.width, bmp.height);
      const ctx = c.getContext('2d')!;
      ctx.drawImage(bmp, 0, 0);
      const d = ctx.getImageData(0, 0, bmp.width, bmp.height).data;
      const colors = new Set<string>();
      for (let i = 0; i < d.length; i += 4) {
        colors.add(`${d[i]},${d[i + 1]},${d[i + 2]}`);
      }
      return [...colors];
    }, dataUrl);
  };
  const assertStripColor = async (
    label: string,
    width: number,
    height: number,
    bar: number,
    expected: 'light' | 'dark'
  ): Promise<void> => {
    const colors = await sampleStripColors(width, height, bar);
    const want = expected === 'light' ? '255,255,255' : '0,0,0';
    assert.deepEqual(colors, [want], `${label} (${width}x${height}, bar=${bar}, ${expected}): strip colors=${JSON.stringify(colors)}`);
  };

  try {
    // 1. Phone (390x844, 844x390) with bar = 24, 36, 48 px on Gannet story
    await page.emulateMedia({ colorScheme: 'light' });
    await resize(390, 844);
    await page.goto(`${baseUrl}/?episode=gannet_plunge_dive&test=true`, { waitUntil: 'domcontentloaded' });
    await ready();
    const isOff = (): Promise<boolean> =>
      page.evaluate(() => document.getElementById('app')?.classList.contains('story-panel-off') ?? false);
    if (await isOff()) await page.keyboard.press('b');

    for (const [w, h, hasPanel] of [
      [390, 844, true],
      [844, 390, false],
    ] as const) {
      await resize(w, h);
      for (const bar of [24, 36, 48] as const) {
        await setBar(bar);
        const limit = h - bar + 0.5;
        const m = await page.evaluate(() => {
          const app = document.getElementById('app')!;
          const appR = app.getBoundingClientRect();
          const canvasR = document.getElementById('ocean-canvas')!.getBoundingClientRect();
          const cardR = document.querySelector('.story-card')?.getBoundingClientRect() ?? null;
          const kameR = document.getElementById('btn-story-archive')?.getBoundingClientRect() ?? null;
          const railR = document.querySelector('.episode-progress-rail')?.getBoundingClientRect() ?? null;
          const readout = document.getElementById('sys-bar-test-readout')?.textContent ?? '';
          return {
            sysBarAttr: app.dataset.sysBar ?? '',
            readout,
            appBottom: appR.bottom,
            canvasBottom: canvasR.bottom,
            cardBottom: cardR?.bottom ?? 0,
            cardH: cardR?.height ?? 0,
            kameBottom: kameR?.bottom ?? 0,
            railTop: railR?.top ?? 0,
            railBottom: railR?.bottom ?? 0,
          };
        });
        assert.equal(m.sysBarAttr, String(bar), `${w}x${h} bar=${bar}: data-sys-bar`);
        assert.equal(m.readout, `bar ${bar}px`, `${w}x${h} bar=${bar}: readout text`);
        assert.ok(m.appBottom <= limit, `${w}x${h} bar=${bar}: #app bottom ${m.appBottom} > ${limit}`);
        assert.ok(m.canvasBottom <= limit, `${w}x${h} bar=${bar}: canvas bottom ${m.canvasBottom} > ${limit}`);
        assert.ok(m.kameBottom <= limit, `${w}x${h} bar=${bar}: Kame bottom ${m.kameBottom} > ${limit}`);
        assert.ok(m.railBottom <= limit, `${w}x${h} bar=${bar}: timeline bottom ${m.railBottom} > ${limit}`);
        if (hasPanel) {
          assert.ok(m.cardH > 0, `${w}x${h} bar=${bar}: story card visible`);
          assert.ok(m.cardBottom <= limit, `${w}x${h} bar=${bar}: panel bottom ${m.cardBottom} > ${limit}`);
          assert.ok(m.cardBottom <= m.railTop + 0.5, `${w}x${h} bar=${bar}: panel (${m.cardBottom}) overlaps timeline (${m.railTop})`);
        }
      }
    }

    // 2. Tablet (768x1024 upright, 1024x768 sideways) with bar = 24 and 48 px on Gannet story and Atlas
    for (const [w, h] of [
      [768, 1024],
      [1024, 768],
    ] as const) {
      await resize(w, h);
      await page.goto(`${baseUrl}/?episode=gannet_plunge_dive&test=true`, { waitUntil: 'domcontentloaded' });
      await ready();
      if (await isOff()) await page.keyboard.press('b');
      for (const bar of [24, 48] as const) {
        await setBar(bar);
        const limit = h - bar + 0.5;
        const m = await page.evaluate(() => {
          const appR = document.getElementById('app')!.getBoundingClientRect();
          const canvasR = document.getElementById('ocean-canvas')!.getBoundingClientRect();
          const cardR = document.querySelector('.story-card')!.getBoundingClientRect();
          const kameR = document.getElementById('btn-story-archive')!.getBoundingClientRect();
          const railR = document.querySelector('.episode-progress-rail')!.getBoundingClientRect();
          return {
            appBottom: appR.bottom,
            canvasBottom: canvasR.bottom,
            cardBottom: cardR.bottom,
            kameBottom: kameR.bottom,
            railTop: railR.top,
            railBottom: railR.bottom,
          };
        });
        assert.ok(m.appBottom <= limit, `tablet ${w}x${h} bar=${bar}: #app`);
        assert.ok(m.canvasBottom <= limit, `tablet ${w}x${h} bar=${bar}: canvas`);
        assert.ok(m.cardBottom <= limit, `tablet ${w}x${h} bar=${bar}: panel`);
        assert.ok(m.kameBottom <= limit, `tablet ${w}x${h} bar=${bar}: Kame`);
        assert.ok(m.railBottom <= limit, `tablet ${w}x${h} bar=${bar}: timeline`);
        assert.ok(m.cardBottom <= m.railTop + 0.5, `tablet ${w}x${h} bar=${bar}: panel above timeline`);
      }

      await page.goto(`${baseUrl}/?test=true`, { waitUntil: 'domcontentloaded' });
      await page.locator('#welcome-overlay:not(.hidden)').waitFor({ state: 'visible' });
      for (const bar of [24, 48] as const) {
        await setBar(bar);
        const appBottom = await page.evaluate(() => document.getElementById('app')!.getBoundingClientRect().bottom);
        assert.ok(appBottom <= h - bar + 0.5, `tablet Atlas ${w}x${h} bar=${bar}: #app bottom ${appBottom}`);
      }
    }

    // 3. Plain strip colour (light & dark, live switch) across Atlas, story, chat, fact card, Field Guide, passport, quiz, settings, shortcuts, end card
    await setBar(36);
    await resize(390, 844);
    await page.goto(`${baseUrl}/?test=true`, { waitUntil: 'domcontentloaded' });
    await page.locator('#welcome-overlay:not(.hidden)').waitFor({ state: 'visible' });
    await page.emulateMedia({ colorScheme: 'light' });
    await settled(page);
    await assertStripColor('Atlas', 390, 844, 36, 'light');
    await page.emulateMedia({ colorScheme: 'dark' });
    await settled(page);
    await assertStripColor('Atlas live dark switch', 390, 844, 36, 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await settled(page);
    await assertStripColor('Atlas live light switch', 390, 844, 36, 'light');

    // Story + overlays on phone portrait (390x844) and sideways (844x390)
    await page.goto(`${baseUrl}/?episode=gannet_plunge_dive&test=true`, { waitUntil: 'domcontentloaded' });
    await ready();
    if (await isOff()) await page.keyboard.press('b');
    await assertStripColor('Story', 390, 844, 36, 'light');

    // Chat drawer
    await page.locator('#btn-story-archive').click();
    await page.locator('#gemini-drawer:not(.hidden)').waitFor({ state: 'visible' });
    await assertStripColor('Chat', 390, 844, 36, 'light');
    await page.keyboard.press('Escape');

    // Field Guide
    await page.keyboard.press('f');
    await page.locator('#guide-overlay:not(.hidden)').waitFor({ state: 'visible' });
    await assertStripColor('Field Guide', 390, 844, 36, 'light');
    await page.locator('#btn-close-guide').click();

    // Passport + Quiz
    await page.keyboard.press('p');
    await page.locator('#passport-modal:not(.hidden)').waitFor({ state: 'visible' });
    await assertStripColor('Passport', 390, 844, 36, 'light');
    const quizBtn = page.locator('[data-stamp-quiz]').first();
    if (await quizBtn.isVisible()) {
      await quizBtn.click();
      await page.locator('#quiz-modal:not(.hidden)').waitFor({ state: 'visible' });
      await assertStripColor('Quiz', 390, 844, 36, 'light');
      await page.locator('#btn-close-quiz').click();
    }
    await page.locator('#btn-close-passport').click();

    // Settings popover
    await page.keyboard.press(',');
    await page.locator('#settings-popover:popover-open').waitFor({ state: 'visible' });
    await assertStripColor('Settings', 390, 844, 36, 'light');
    await page.keyboard.press('Escape');

    // Shortcuts popover (upright and sideways)
    await page.keyboard.press('?');
    await page.locator('#shortcuts-popover:popover-open').waitFor({ state: 'visible' });
    await assertStripColor('Shortcuts', 390, 844, 36, 'light');
    await page.keyboard.press('Escape');

    // End card and Shortcuts on sideways phone
    await resize(844, 390);
    await page.keyboard.press('?');
    await page.locator('#shortcuts-popover:popover-open').waitFor({ state: 'visible' });
    await assertStripColor('Shortcuts sideways', 844, 390, 36, 'light');
    await page.keyboard.press('Escape');
    await page.evaluate(() => {
      const dlg = document.getElementById('complete-overlay') as HTMLDialogElement | null;
      if (dlg && !dlg.open) dlg.show();
    });
    await settled(page);
    await assertStripColor('End card sideways light', 844, 390, 36, 'light');
    await page.emulateMedia({ colorScheme: 'dark' });
    await settled(page);
    await assertStripColor('End card sideways dark', 844, 390, 36, 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.evaluate(() => {
      const dlg = document.getElementById('complete-overlay') as HTMLDialogElement | null;
      if (dlg?.open) dlg.close();
    });

    // 4. Bar 0 -> 36 -> 0 during a story: app follows, story does not restart or change chapter
    await resize(390, 844);
    await setBar(0);
    await page.keyboard.press('2');
    await page.waitForFunction(() => document.getElementById('chapter-circle')?.dataset.activeStep === '1');
    for (const bar of [0, 36, 0] as const) {
      await setBar(bar);
      const state = await page.evaluate(() => ({
        h: Math.round(document.getElementById('app')!.getBoundingClientRect().height),
        sysBar: document.getElementById('app')!.dataset.sysBar,
        step: document.getElementById('chapter-circle')?.dataset.activeStep,
      }));
      assert.equal(state.h, 844 - bar, `bar ${bar}: #app height`);
      assert.equal(state.sysBar, String(bar), `bar ${bar}: data-sys-bar`);
      assert.equal(state.step, '1', `bar ${bar}: chapter did not reset`);
    }

    // 5. Bar = 0 px on 390x844, 844x390 and 1280x800: everything stays at the full viewport edge
    await setBar(0);
    for (const [w, h] of [
      [390, 844],
      [844, 390],
      [1280, 800],
    ] as const) {
      await resize(w, h);
      const m = await page.evaluate(() => ({
        appBottom: Math.round(document.getElementById('app')!.getBoundingClientRect().bottom),
        railBottom: Math.round(document.querySelector('.episode-progress-rail')!.getBoundingClientRect().bottom),
        sysBar: document.getElementById('app')!.dataset.sysBar,
      }));
      assert.equal(m.appBottom, h, `bar=0 ${w}x${h}: #app bottom`);
      assert.equal(m.railBottom, h, `bar=0 ${w}x${h}: rail bottom`);
      assert.equal(m.sysBar, '0', `bar=0 ${w}x${h}: data-sys-bar`);
    }

    // 6. 390x844, bar = 36 px: tapping an animal still opens its own fact card, above the strip
    await resize(390, 844);
    await setBar(36);
    await page.goto(`${baseUrl}/?diver=whale&test=true`, { waitUntil: 'domcontentloaded' });
    await ready();
    await page.waitForTimeout(600);
    await page.keyboard.press('Space');
    // Scan the middle water column for a pointer cursor (the whale) and tap it with a real click.
    let tapped = false;
    for (let y = 180; y <= 620 && !tapped; y += 28) {
      for (let x = 90; x <= 300 && !tapped; x += 30) {
        await page.mouse.move(x, y);
        const canClick = await page.evaluate(() =>
          document.getElementById('ocean-canvas')!.classList.contains('can-click')
        );
        if (canClick) {
          await page.mouse.click(x, y);
          await page.locator('#fact-popup:not(.hidden)').waitFor({ state: 'visible', timeout: 3000 });
          tapped = true;
        }
      }
    }
    assert.equal(tapped, true, 'Tapping an animal with 36 px bar opens its fact card');
    const factBottom = await page.evaluate(() => document.getElementById('fact-popup')!.getBoundingClientRect().bottom);
    assert.ok(factBottom <= 844 - 36 + 0.5, `Fact card bottom (${factBottom}) must stay above the 36 px strip`);
    await assertStripColor('Fact card', 390, 844, 36, 'light');
  } finally {
    await cdp.send('Emulation.setSafeAreaInsetsOverride', {
      insets: { bottom: 0, top: 0, left: 0, right: 0 },
    }).catch(() => {});
    await cdp.detach().catch(() => {});
    await page.emulateMedia({ colorScheme: 'light' }).catch(() => {});
  }
}
