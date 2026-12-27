import assert from 'node:assert/strict';
import type { Browser, BrowserContext, Page } from 'playwright';

interface ContractSession {
  context: BrowserContext;
  page: Page;
  assertClean: (contextLabel: string) => void;
}

type CreateSession = (viewport?: { width: number; height: number }) => Promise<ContractSession>;
type View = 'atlas' | 'depth';

const CARD = '#atlas-preview-card';
const CTA = `${CARD} .atlas-preview-cta`;
const BODY = `${CARD} .atlas-preview-body`;

async function openTouchPage(browser: Browser, baseUrl: string, width: number, height: number): Promise<{ context: BrowserContext; page: Page; errors: string[] }> {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto(`${baseUrl}/?test=true`, { waitUntil: 'domcontentloaded' });
  await page.locator('.atlas-cluster').first().waitFor({ state: 'visible' });
  return { context, page, errors };
}

async function openView(page: Page, view: View): Promise<void> {
  await page.locator(`#btn-view-${view}`).click();
  await page.locator(view === 'depth' ? '#atlas-depth-markers .depth-marker' : '.atlas-cluster').first().waitFor({ state: 'visible' });
}

interface CardReport {
  id: string;
  width: number;
  height: number;
  /** The button is completely inside the card and the map. */
  buttonInside: boolean;
  /** Before any scrolling, the text fades out exactly when more of it follows. */
  fadeRight: boolean;
  /** Pixels between the last line and the button, once scrolled to the end. */
  endGap: number;
}

/** Fills the open view's own card with each of the 32 entries in turn and measures it. */
const measureCards = (page: Page, view: View, extraText = ''): Promise<CardReport[]> =>
  page.evaluate(
    async ([wrapId, extra]) => {
      const catalogUrl = '/dist/ui/atlasCatalog.js';
      const { buildAtlasCatalog, fillAtlasPreviewCard } = (await import(catalogUrl)) as typeof import('../../ts/ui/atlasCatalog.js');
      const card = document.getElementById('atlas-preview-card')!;
      const wrap = document.getElementById(wrapId!)!;
      if (!wrap.contains(card)) throw new Error(`the card is not in ${wrapId}`);
      return buildAtlasCatalog().map((entry) => {
        fillAtlasPreviewCard(card, { ...entry, description: entry.description + extra }, '18.3°S, 147.7°E', () => undefined);
        card.style.left = card.style.top = '10px';
        const c = card.getBoundingClientRect();
        const w = wrap.getBoundingClientRect();
        const b = card.querySelector('.atlas-preview-cta')!.getBoundingClientRect();
        const body = card.querySelector('.atlas-preview-body');
        const fadeRight = !!body && (getComputedStyle(body).maskImage !== 'none') === body.scrollHeight > body.clientHeight + 2;
        if (body) body.scrollTop = body.scrollHeight;
        const text = document.createRange();
        text.selectNodeContents(card.querySelector('.atlas-preview-tag')!);
        return {
          id: entry.id,
          width: Math.round(c.width),
          height: Math.round(c.height),
          buttonInside: b.width > 0 && b.top > c.top && b.bottom < Math.min(c.bottom, w.bottom) && b.left > c.left && b.right < c.right,
          fadeRight,
          endGap: b.top - text.getBoundingClientRect().bottom,
        };
      });
    },
    [view === 'depth' ? 'atlas-depth-wrap' : 'atlas-map-wrap', extraText] as const
  );

async function assertAllCards(
  browser: Browser,
  baseUrl: string,
  size: { width: number; height: number; cardWidth: number; phone: boolean }
): Promise<void> {
  const { context, page, errors } = await openTouchPage(browser, baseUrl, size.width, size.height);
  try {
    for (const view of ['atlas', 'depth'] as const) {
      await openView(page, view);
      for (const extra of ['', ' And one more sentence that makes this text a good deal longer.'.repeat(6)]) {
        const label = `${size.width}x${size.height} ${view}${extra ? ', long text' : ''}`;
        const cards = await measureCards(page, view, extra);
        assert.equal(cards.length, 32);
        assert.deepEqual(cards.filter((c) => !c.buttonInside).map((c) => c.id), [], `${label}: cut-off buttons`);
        assert.deepEqual([...new Set(cards.map((c) => c.width))], [size.cardWidth], `${label}: card width`);
        assert.deepEqual(cards.filter((c) => !c.fadeRight).map((c) => c.id), [], `${label}: only a card with more text fades`);
        if (!size.phone) continue;
        assert.ok(Math.max(...cards.map((c) => c.height)) <= 200, `${label}: card height`);
        assert.deepEqual(cards.filter((c) => c.endGap < 12).map((c) => c.id), [], `${label}: last line too close to the button`);
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

const bodyState = (page: Page): Promise<{ top: number; more: boolean; faded: boolean }> =>
  page.locator(BODY).evaluate((el) => ({
    top: el.scrollTop,
    more: el.scrollHeight - el.clientHeight - el.scrollTop > 2,
    faded: getComputedStyle(el).maskImage !== 'none',
  }));

const badgeAndCornerOnOneLine = (page: Page): Promise<boolean> =>
  page.locator(`${CARD} .atlas-preview-top`).evaluate((el) =>
    [...el.children].every((child) => {
      const range = document.createRange();
      range.selectNodeContents(child);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size === 1;
    })
  );

/** The open card as a visitor sees it, then scrolled to its end. */
const readOpenCard = (page: Page): Promise<{ title: string; width: number; height: number; startTop: number; buttonInside: boolean; endGap: number }> =>
  page.locator(CARD).evaluate((card) => {
    const c = card.getBoundingClientRect();
    const w = card.parentElement!.getBoundingClientRect();
    const b = card.querySelector('.atlas-preview-cta')!.getBoundingClientRect();
    const body = card.querySelector('.atlas-preview-body') ?? card;
    const startTop = body.scrollTop;
    body.scrollTop = body.scrollHeight;
    const text = document.createRange();
    text.selectNodeContents(card.querySelector('.atlas-preview-tag')!);
    return {
      title: card.querySelector('.atlas-preview-title')!.textContent ?? '',
      width: Math.round(c.width),
      height: Math.round(c.height),
      startTop,
      buttonInside: b.width > 0 && b.top > c.top && b.left > c.left && b.right < Math.min(c.right, w.right) && b.bottom < Math.min(c.bottom, w.bottom),
      endGap: b.top - text.getBoundingClientRect().bottom,
    };
  });

/** Opens all 32 cards the way a finger does, through their regions and groups, at the place the app gives them. */
async function assertTappedCards(browser: Browser, baseUrl: string, width: number, height: number, view: View): Promise<void> {
  const { context, page, errors } = await openTouchPage(browser, baseUrl, width, height);
  const label = `${width}x${height} ${view}, tapped`;
  const seen = new Set<string>();
  const problems: string[] = [];
  /** `Esc` is ignored for 380 ms after the last one. */
  const escape = async (): Promise<void> => {
    await page.waitForTimeout(400);
    await page.keyboard.press('Escape');
  };
  const tapAll = async (layer: string, attribute: string): Promise<void> => {
    const ids = await page.locator(`${layer} [${attribute}]`).evaluateAll((els, name) => els.map((el) => el.getAttribute(name)!), attribute);
    for (const id of ids) {
      if (await page.locator(CARD).isVisible()) await escape();
      await page.locator(`${layer} [${attribute}="${id}"]`).tap();
      await page.locator(CTA).waitFor({ state: 'visible' });
      const card = await readOpenCard(page);
      seen.add(card.title);
      if (!card.buttonInside || card.endGap < 12 || card.width !== 240 || card.height > 200 || card.startTop !== 0) problems.push(`${id}: ${JSON.stringify(card)}`);
      if (view === 'depth' && !(await badgeAndCornerOnOneLine(page))) problems.push(`${id}: badge and depth on two lines`);
    }
    if (ids.length > 0) await escape();
  };
  try {
    await openView(page, view);
    await page.waitForTimeout(500);
    const markers = view === 'depth' ? '#atlas-depth-markers' : '#atlas-marker-layer';
    const pinAttribute = view === 'depth' ? 'data-entry-id' : 'data-pin-id';
    const groupIds = (): Promise<string[]> =>
      page.locator(`${markers} [data-cluster-id]`).evaluateAll((els) => els.map((el) => el.getAttribute('data-cluster-id')!));
    await tapAll(markers, pinAttribute);
    // Some map regions hold smaller groups of their own
    const paths = (await groupIds()).map((id) => [id]);
    for (let path = paths.shift(); path; path = paths.shift()) {
      for (const id of path) {
        await page.locator(`${markers} [data-cluster-id="${id}"]`).tap();
        await page.waitForTimeout(800);
      }
      if (view === 'atlas') paths.push(...(await groupIds()).map((id) => [...path!, id]));
      await tapAll(view === 'depth' ? '#atlas-depth-panel' : markers, pinAttribute);
      for (let i = 0; i < path.length; i++) {
        if (view === 'atlas' && !(await page.locator('#btn-atlas-back').isVisible())) break;
        await escape();
        await page.waitForTimeout(800);
      }
    }
    assert.deepEqual(problems, [], label);
    assert.equal(seen.size, 32, `${label}: every card opened`);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

/** A finger on a phone: tap a pin, read on by scrolling, open another pin, start its story. */
async function assertPhoneFlow(browser: Browser, baseUrl: string): Promise<void> {
  const { context, page, errors } = await openTouchPage(browser, baseUrl, 412, 915);
  try {
    await page.locator('.atlas-cluster[data-cluster-id="indo_pacific"]').tap();
    const pin = (id: string) => page.locator(`.atlas-pin[data-pin-id="episode:${id}"]`);
    await pin('coral_spawning').waitFor({ state: 'visible' });
    await page.waitForTimeout(800);
    await pin('coral_spawning').tap();
    await page.locator(CTA).waitFor({ state: 'visible' });
    await page.waitForFunction((sel) => getComputedStyle(document.querySelector(sel)!).maskImage !== 'none', BODY);
    assert.deepEqual(await bodyState(page), { top: 0, more: true, faded: true });
    await page.locator(BODY).evaluate((el) => el.scrollTo(0, el.scrollHeight));
    await page.waitForFunction((sel) => getComputedStyle(document.querySelector(sel)!).maskImage === 'none', BODY);

    // Turning the phone keeps the button
    await page.setViewportSize({ width: 915, height: 412 });
    await page.waitForTimeout(400);
    const inside = await page.locator(CARD).evaluate((card) => {
      const c = card.getBoundingClientRect();
      const b = card.querySelector('.atlas-preview-cta')!.getBoundingClientRect();
      return b.height > 0 && b.bottom < c.bottom && b.top > c.top;
    });
    assert.ok(inside, 'The card stays open and its button inside after turning the phone');
    await page.setViewportSize({ width: 412, height: 915 });
    await page.waitForTimeout(400);

    await page.keyboard.press('Escape');
    assert.equal(await page.locator(CARD).isVisible(), false, 'Esc closes the card');
    await pin('mantis_shrimp_strike').tap();
    await page.locator(CTA).waitFor({ state: 'visible' });
    assert.match((await page.locator(`${CARD} .atlas-preview-title`).textContent()) ?? '', /Mantis Shrimp/);
    assert.equal((await bodyState(page)).top, 0, 'A new card starts at the top');

    // Keyboard: the text can be reached and scrolled, then the button follows
    await page.locator(CTA).focus();
    await page.keyboard.press('Shift+Tab');
    assert.ok(await page.locator(BODY).evaluate((el) => el === document.activeElement), 'Tab reaches the text');
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction((sel) => document.querySelector(sel)!.scrollTop > 0, BODY);
    assert.match((await page.locator(`${CARD} .atlas-preview-title`).textContent()) ?? '', /Mantis Shrimp/, 'Arrows scroll the text and leave the map alone');
    await page.keyboard.press('Tab');
    assert.ok(await page.locator(CTA).evaluate((el) => el === document.activeElement), 'Tab reaches the button');

    await page.locator(CTA).tap();
    await page.waitForFunction(() => document.getElementById('welcome-overlay')!.classList.contains('hidden'));
    assert.match(page.url(), /episode=mantis_shrimp_strike/);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

/** A phone on its side, map: the first tap opens the small card, a second tap on the same pin starts the story. */
async function assertSecondTapStarts(browser: Browser, baseUrl: string): Promise<void> {
  const { context, page, errors } = await openTouchPage(browser, baseUrl, 667, 375);
  try {
    await page.locator('.atlas-cluster[data-cluster-id="indo_pacific"]').tap();
    const pin = page.locator('.atlas-pin[data-pin-id="episode:coral_spawning"]');
    await pin.waitFor({ state: 'visible' });
    await page.waitForTimeout(800);
    await pin.tap();
    await page.locator(CTA).waitFor({ state: 'visible' });
    const card = await readOpenCard(page);
    assert.ok(card.buttonInside && card.endGap >= 12 && card.width === 240 && card.height <= 200, JSON.stringify(card));
    assert.doesNotMatch(page.url(), /episode=/, 'The first tap only opens the card');
    await pin.tap();
    await page.waitForFunction(() => location.search.includes('episode=coral_spawning'), undefined, { timeout: 5000 });
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

/** Depth: the small card opens by a tap, high and low in the column, with one line of badge and depth. */
async function assertDepthTopLine(browser: Browser, baseUrl: string): Promise<void> {
  for (const [width, height] of [[412, 915], [667, 375], [834, 1194]] as const) {
    const { context, page } = await openTouchPage(browser, baseUrl, width, height);
    try {
      await openView(page, 'depth');
      await page.waitForTimeout(500);
      for (const id of ['episode:gannet_plunge_dive', 'diver:whale']) {
        const icon = page.locator(`#atlas-depth-markers [data-entry-id="${id}"]`);
        if (!(await icon.evaluate((el) => el.classList.contains('is-selected'))) || width < 640 || height < 500) await icon.tap();
        await page.locator(CTA).waitFor({ state: 'visible' });
        assert.ok(await badgeAndCornerOnOneLine(page), `${width}x${height} ${id}: badge and depth on one line`);
        assert.doesNotMatch((await page.locator(`${CARD} .atlas-preview-coords`).textContent()) ?? '', /Zone/);
      }
    } finally {
      await context.close();
    }
  }
}

/** Depth on a phone or tablet: wherever the page is scrolled to, a tapped icon's whole card ends up on the screen. */
async function assertDepthCardOnScreen(browser: Browser, baseUrl: string, width: number, height: number): Promise<void> {
  const { context, page, errors } = await openTouchPage(browser, baseUrl, width, height);
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openView(page, 'depth');
    await page.waitForTimeout(400);
    const offScreen = await page.evaluate(async () => {
      const card = document.getElementById('atlas-preview-card')!;
      const wrap = document.getElementById('atlas-depth-wrap')!;
      let scroller: HTMLElement | null = wrap.parentElement;
      while (scroller && !(scroller.scrollHeight > scroller.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
      const page = scroller ?? (document.scrollingElement as HTMLElement);
      const frame = (): Promise<void> => new Promise((done) => requestAnimationFrame(() => done()));
      const bad: string[] = [];
      let taps = 0;
      for (let from = 0; ; from += 90) {
        page.scrollTop = from;
        const start = page.scrollTop;
        const groups = [...document.querySelectorAll<HTMLElement>('#atlas-depth-markers [data-cluster-id]')].map((el) => el.dataset.clusterId!);
        const targets = [...document.querySelectorAll<HTMLElement>('#atlas-depth-markers [data-entry-id]')].map((el) => ({ id: el.dataset.entryId!, group: '' }));
        for (const group of groups) {
          document.querySelector<HTMLElement>(`#atlas-depth-markers [data-cluster-id="${group}"]`)!.click();
          await frame();
          for (const el of document.querySelectorAll<HTMLElement>('#atlas-depth-panel [data-entry-id]')) targets.push({ id: el.dataset.entryId!, group });
          wrap.click();
        }
        for (const { id, group } of targets) {
          if (group) document.querySelector<HTMLElement>(`#atlas-depth-markers [data-cluster-id="${group}"]`)!.click();
          page.scrollTop = start;
          await frame();
          const icon = document.querySelector<HTMLElement>(`#atlas-depth-${group ? 'panel' : 'markers'} [data-entry-id="${id}"]`)!;
          const at = icon.getBoundingClientRect();
          // Only what a finger can reach
          if (at.top < 0 || at.bottom > innerHeight) {
            wrap.click();
            continue;
          }
          const touch = { pointerType: 'touch', bubbles: true, cancelable: true };
          icon.dispatchEvent(new PointerEvent('pointerdown', touch));
          icon.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
          await frame();
          taps++;
          const c = card.getBoundingClientRect();
          // Page scrolling stops at whole pixels
          if (c.height === 0 || c.top <= -1 || c.bottom >= innerHeight + 1) bad.push(`${id}${group ? ' in a group' : ''} from ${start}: ${Math.round(c.top)} to ${Math.round(c.bottom)}`);
          wrap.click();
          wrap.click();
        }
        if (start < from) break;
      }
      return { bad, taps };
    });
    assert.ok(offScreen.taps > 20, `${width}x${height}: only ${offScreen.taps} icons tapped`);
    assert.deepEqual(offScreen.bad, [], `${width}x${height}: Depth cards that leave the screen, of ${offScreen.taps} taps`);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

/** Region cards on a phone-sized window with a mouse: one scroll area, the button always in view. */
async function assertRegionCard(createSession: CreateSession, baseUrl: string): Promise<void> {
  const { context, page, assertClean } = await createSession({ width: 390, height: 844 });
  try {
    await page.goto(`${baseUrl}/?test=true`, { waitUntil: 'domcontentloaded' });
    await page.locator('.atlas-cluster[data-cluster-id="americas_hawaii"]').hover();
    await page.locator(CTA).waitFor({ state: 'visible' });
    const region = await page.locator(CARD).evaluate((card) => {
      const c = card.getBoundingClientRect();
      const b = card.querySelector('.atlas-preview-cta')!.getBoundingClientRect();
      const members = card.querySelector('.atlas-preview-members')!;
      return { inside: b.bottom < c.bottom && b.top > c.top, nested: members.scrollHeight > members.clientHeight + 1, height: c.height };
    });
    assert.ok(region.inside, 'Region card: button inside');
    assert.equal(region.nested, false, 'Region card: the list does not scroll on its own');
    assert.ok(region.height <= 200);
    assertClean('[interaction] atlas-preview-card region');
  } finally {
    await context.close();
  }
}

/** Map & Depth on phones and tablets: tapping a pin moves the page until the whole card shows, and a second tap on the same spot does not close it. */
async function assertCardScrollsIntoView(browser: Browser, baseUrl: string): Promise<void> {
  const scrollTopOf = (page: Page): Promise<number> =>
    page.evaluate(() => {
      const el = document.getElementById('welcome-overlay');
      return el ? el.scrollTop : window.scrollY;
    });

  // Map, sideways phone (861×384): tapping Narwhal and two other pins brings the whole card on screen; a second tap on the same spot keeps it open
  {
    const { context, page, errors } = await openTouchPage(browser, baseUrl, 861, 384);
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`${baseUrl}/?atlas=americas_hawaii&test=true`, { waitUntil: 'domcontentloaded' });
      await page.locator('.atlas-pin').first().waitFor({ state: 'visible' });
      await page.waitForTimeout(800);

      for (const id of ['diver:narwhal', 'diver:leatherback', 'diver:beaked_whale']) {
        await page.evaluate(() => {
          const el = document.getElementById('welcome-overlay');
          if (el) el.scrollTop = 0;
        });
        const pin = page.locator(`.atlas-pin[data-pin-id="${id}"]`);
        const box = await pin.boundingBox();
        assert.ok(box, `${id}: pin bounding box`);
        const tapX = box.x + box.width / 2;
        const tapY = Math.min(380, box.y + box.height / 2);
        await page.touchscreen.tap(tapX, tapY);
        await page.locator(CTA).waitFor({ state: 'visible' });
        await page.waitForTimeout(100);
        const card = await page.locator(CARD).evaluate((el) => {
          const r = el.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, vh: window.innerHeight };
        });
        assert.ok(card.top >= 7 && card.bottom <= card.vh - 7, `861x384 map ${id}: card on screen (${Math.round(card.top)}..${Math.round(card.bottom)} in ${card.vh})`);

        if (id === 'diver:narwhal') {
          await page.touchscreen.tap(tapX, tapY);
          await page.waitForTimeout(150);
          assert.equal(await page.locator(CARD).isVisible(), true, '861x384 map Narwhal: second tap on the same spot does not close the card');
        }
        await page.waitForTimeout(400);
        await page.keyboard.press('Escape');
      }
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  }

  // Depth, 390×844: tapping Sperm Whale twice on the same spot does not close the card
  {
    const { context, page, errors } = await openTouchPage(browser, baseUrl, 390, 844);
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openView(page, 'depth');
      await page.waitForTimeout(400);
      const whale = page.locator('#atlas-depth-markers [data-entry-id="diver:whale"]');
      const box = await whale.boundingBox();
      assert.ok(box, 'whale bounding box');
      const tapX = box.x + box.width / 2;
      const tapY = box.y + box.height / 2;
      await page.touchscreen.tap(tapX, tapY);
      await page.locator(CTA).waitFor({ state: 'visible' });
      await page.waitForTimeout(100);
      await page.touchscreen.tap(tapX, tapY);
      await page.waitForTimeout(150);
      assert.equal(await page.locator(CARD).isVisible(), true, '390x844 Depth whale: second tap on the same spot does not close the card');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  }

  // Depth, turning 412×915 -> 915×412 with Sperm Whale card open keeps the whole card on screen
  {
    const { context, page, errors } = await openTouchPage(browser, baseUrl, 412, 915);
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openView(page, 'depth');
      await page.waitForTimeout(400);
      await page.locator('#atlas-depth-markers [data-entry-id="diver:whale"]').tap();
      await page.locator(CTA).waitFor({ state: 'visible' });
      await page.setViewportSize({ width: 915, height: 412 });
      await page.waitForTimeout(400);
      const card = await page.locator(CARD).evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, vh: window.innerHeight };
      });
      assert.ok(card.top >= 7 && card.bottom <= card.vh - 7, `Depth 412x915->915x412 whale: card on screen (${Math.round(card.top)}..${Math.round(card.bottom)} in ${card.vh})`);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  }

  // Depth, 1024×768: tapping Penguin after scrolling down leaves the 8 px gap at the top
  {
    const { context, page, errors } = await openTouchPage(browser, baseUrl, 1024, 768);
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openView(page, 'depth');
      await page.waitForTimeout(400);
      await page.evaluate(() => {
        const el = document.getElementById('welcome-overlay');
        if (el) el.scrollTop = 300;
      });
      await page.waitForTimeout(100);
      await page.locator('#atlas-depth-markers [data-entry-id="diver:penguin"]').tap();
      await page.locator(CTA).waitFor({ state: 'visible' });
      await page.waitForTimeout(100);
      const top = await page.locator(CARD).evaluate((el) => el.getBoundingClientRect().top);
      assert.ok(top >= 7, `1024x768 Depth Penguin: card keeps 8 px top gap (got ${top.toFixed(1)})`);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  }

  // Map, upright phone (412×915): tapping a pin moves the page no more than today (0 px)
  {
    const { context, page, errors } = await openTouchPage(browser, baseUrl, 412, 915);
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`${baseUrl}/?atlas=americas_hawaii&test=true`, { waitUntil: 'domcontentloaded' });
      await page.locator('.atlas-pin').first().waitFor({ state: 'visible' });
      await page.waitForTimeout(800);
      const before = await scrollTopOf(page);
      await page.locator('.atlas-pin[data-pin-id="diver:narwhal"]').tap();
      await page.locator(CTA).waitFor({ state: 'visible' });
      await page.waitForTimeout(100);
      const after = await scrollTopOf(page);
      assert.equal(after, before, `412x915 map Narwhal: page scroll unchanged (${before} -> ${after})`);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  }
}

/** Contract test for the Atlas card in the map and the Depth view: its button is never cut off, on any screen. */
export async function assertAtlasPreviewCardContract(createSession: CreateSession, baseUrl: string): Promise<void> {
  const host = await createSession();
  try {
    const browser = host.context.browser();
    assert.ok(browser, 'Chromium browser must be initialized');
    const phones = [[412, 915], [360, 740], [667, 375]].map(([width, height]) => ({ width: width!, height: height!, cardWidth: 240, phone: true }));
    const larger = [[834, 1194, 280], [800, 520, 280], [1280, 800, 320]].map(([width, height, cardWidth]) => ({ width: width!, height: height!, cardWidth: cardWidth!, phone: false }));
    await Promise.all(phones.map((size) => assertAllCards(browser, baseUrl, size)));
    await Promise.all(larger.map((size) => assertAllCards(browser, baseUrl, size)));
    await Promise.all([
      assertPhoneFlow(browser, baseUrl),
      assertSecondTapStarts(browser, baseUrl),
      assertDepthTopLine(browser, baseUrl),
      assertRegionCard(createSession, baseUrl),
      assertCardScrollsIntoView(browser, baseUrl),
      ...[[412, 915], [390, 844], [667, 375], [568, 320], [1024, 768]].map(([width, height]) => assertDepthCardOnScreen(browser, baseUrl, width!, height!)),
    ]);
    await Promise.all(
      phones.slice(0, 2).flatMap(({ width, height }) => (['atlas', 'depth'] as const).map((view) => assertTappedCards(browser, baseUrl, width, height, view)))
    );
  } finally {
    await host.context.close();
  }
}
