import assert from 'node:assert/strict';
import type { BrowserContext, Page } from 'playwright';

interface ContractSession {
  context: BrowserContext;
  page: Page;
  assertClean: (contextLabel: string) => void;
}

type CreateSession = (viewport?: { width: number; height: number }) => Promise<ContractSession>;

const WHALE = '#atlas-depth-markers [data-entry-id="diver:whale"]';

async function openDepthView(page: Page, baseUrl: string): Promise<void> {
  await page.goto(`${baseUrl}/?test=true`, { waitUntil: 'domcontentloaded' });
  await page.locator('#btn-view-depth').click();
  await page.locator('#atlas-depth-markers .depth-marker').first().waitFor({ state: 'visible' });
}

const isOpen = (page: Page, id: string): Promise<boolean> => page.locator(`#${id}`).isVisible();

const cardTitle = async (page: Page): Promise<string> =>
  (await isOpen(page, 'atlas-preview-card'))
    ? ((await page.locator('#atlas-preview-card .atlas-preview-title').textContent()) ?? '')
    : '';

const highlighted = (page: Page): Promise<(string | undefined)[]> =>
  page.locator('#atlas-depth-markers .is-selected').evaluateAll((els) =>
    els.map((el) => (el as HTMLElement).dataset.entryId ?? (el as HTMLElement).dataset.clusterId)
  );

const GANNET = 'episode:gannet_plunge_dive';

async function launchFromDepth(page: Page, id: string): Promise<void> {
  await page.locator(`#atlas-depth-markers [data-entry-id="${id}"]`).focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.getElementById('welcome-overlay')!.classList.contains('hidden'));
}

type Box = { left: number; top: number; right: number; bottom: number };
const boxOf = (page: Page, selector: string): Promise<Box> =>
  page.locator(selector).evaluate((el) => {
    const { left, top, right, bottom } = el.getBoundingClientRect();
    return { left, top, right, bottom };
  });

/** A point on screen with only water around it. The page may be scrolled, so what is below the card can be the text under the map. */
const openWaterPoint = (page: Page): Promise<{ x: number; y: number } | null> =>
  page.evaluate(() => {
    const wrap = document.getElementById('atlas-depth-wrap')!;
    const clearance = 16;
    const isWater = (x: number, y: number): boolean => {
      const el = document.elementFromPoint(x, y);
      return !!el && wrap.contains(el) && !el.closest('.depth-marker, .atlas-depth-rail, #atlas-preview-card, #atlas-depth-panel, button, a');
    };
    const { left, top, right, bottom } = wrap.getBoundingClientRect();
    for (let x = right - 20; x > left + 80; x -= 20) {
      for (let y = Math.max(top, 0) + 20; y < Math.min(bottom, window.innerHeight) - 20; y += 10) {
        const around = [[0, 0], [-clearance, 0], [clearance, 0], [0, -clearance], [0, clearance]] as const;
        if (around.every(([dx, dy]) => isWater(x + dx, y + dy))) return { x, y };
      }
    }
    return null;
  });

/** Zone names on screen that the card or an icon overlaps. */
const hiddenZoneNames = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const names = [...document.querySelectorAll<HTMLElement>('.depth-zone-name')].filter((el) => el.style.visibility !== 'hidden');
    if (names.length < 4) return [`only ${names.length} names on screen`];
    const covers = [...document.querySelectorAll('#atlas-depth-markers .depth-marker-disc, #atlas-preview-card')].map((el) => el.getBoundingClientRect());
    return names
      .filter((el) => {
        const n = el.getBoundingClientRect();
        return covers.some((c) => c.right > n.left && c.left < n.right && c.bottom > n.top && c.top < n.bottom);
      })
      .map((el) => el.textContent!);
  });

/** The 32 icons are shared between this many pages, which run side by side. */
const SWEEP_PAGES = 4;

/** Every icon: the card opens in one place, covers next to nothing, and the mouse reaches it across other icons. */
export async function assertCardReachedFromEveryIcon(
  createSession: CreateSession,
  baseUrl: string,
  viewport: { width: number; height: number },
  mayCover: number
): Promise<void> {
  const sweep = async (part: number): Promise<void> => {
    const { context, page } = await createSession(viewport);
    try {
      // The app's timers run on a clock that only the mouse steps move on, so a busy machine changes nothing
      await page.clock.install();
      await openDepthView(page, baseUrl);
      await page.waitForFunction(() => document.getElementById('atlas-depth-wrap')!.getAnimations().length === 0);
      await page.locator('#atlas-depth-wrap').evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
      await page.clock.pauseAt(Date.now() + 60_000);
      const wrap = await boxOf(page, '#atlas-depth-wrap');
      const ids = await page.locator('#atlas-depth-markers [data-entry-id]').evaluateAll((els) =>
        els.map((el) => (el as HTMLElement).dataset.entryId!)
      );
      assert.equal(ids.length, 32);
      // The break mark sits on the ruler's line, inside the column, and clear of the 3,000 m number
      const mark = await boxOf(page, '.depth-scale-break');
      const last = await boxOf(page, '.depth-tick-label >> nth=-1');
      assert.ok(Math.abs((mark.left + mark.right) / 2 - wrap.left - 37) <= 1.5, 'the break mark is on the ruler line');
      assert.ok(mark.top >= last.top + 6 && mark.bottom <= wrap.bottom, 'the break mark is under the last number');
      for (const id of ids.filter((_, i) => i % SWEEP_PAGES === part)) {
        const icon = await boxOf(page, `#atlas-depth-markers [data-entry-id="${id}"]`);
        const from = { x: (icon.left + icon.right) / 2, y: (icon.top + icon.bottom) / 2 };
        await page.mouse.move(2, 2);
        await page.clock.fastForward(500);
        await page.mouse.move(from.x, from.y);
        await page.clock.fastForward(200);
        assert.deepEqual(await highlighted(page), [id]);
        const card = await boxOf(page, '#atlas-preview-card');
        assert.ok(Math.abs(card.top - wrap.top - 11) <= 1 && Math.abs(wrap.right - card.right - 11) <= 1, `${id}: the card is at the top right`);
        const covered = await page.locator('#atlas-depth-markers .depth-marker-disc').evaluateAll(
          (els, c) => els.filter((el) => el.getBoundingClientRect().right > c.left && el.getBoundingClientRect().top < c.bottom).length,
          card
        );
        assert.ok(covered <= mayCover, `${id}: the card covers ${covered} icons`);
        assert.deepEqual(await hiddenZoneNames(page), [], `${id}: zone names under the card or an icon`);
        const cta = await boxOf(page, '#atlas-preview-card .atlas-preview-cta');
        const to = { x: (cta.left + cta.right) / 2, y: (cta.top + cta.bottom) / 2 };
        for (let i = 1; i <= 10; i++) {
          await page.mouse.move(from.x + ((to.x - from.x) * i) / 10, from.y + ((to.y - from.y) * i) / 10);
          await page.clock.fastForward(16);
        }
        assert.deepEqual(await highlighted(page), [id], `${id}: its card must survive the way to the button`);
        assert.ok(await page.locator('#atlas-preview-card .atlas-preview-cta').evaluate((el) => el.matches(':hover')), `${id}: button reached`);
      }
    } finally {
      await context.close();
    }
  };
  await Promise.all(Array.from({ length: SWEEP_PAGES }, (_, part) => sweep(part)));
}

/** The card's fixed place, the starting animal, the way back from a dive, and the mouse's way to the card. */
export async function assertDepthPreviewContract(
  createSession: CreateSession,
  baseUrl: string
): Promise<void> {
  await Promise.all([
    assertCardReachedFromEveryIcon(createSession, baseUrl, { width: 834, height: 1194 }, 0),
    assertStartAndReturn(createSession, baseUrl),
    assertStartingAnimalVaries(createSession, baseUrl),
    assertPhoneOnlyHighlights(createSession, baseUrl),
  ]);
}

async function assertStartAndReturn(createSession: CreateSession, baseUrl: string): Promise<void> {
  const tablet = await createSession({ width: 834, height: 1194 });
  try {
    const { page } = tablet;
    await page.goto(`${baseUrl}/?test=true`, { waitUntil: 'domcontentloaded' });
    const entriesBefore = await page.evaluate(() => history.length);
    await page.locator('#btn-view-depth').click();
    await page.locator('#atlas-preview-card').waitFor({ state: 'visible' });
    assert.match(await cardTitle(page), /Sperm Whale/);
    assert.deepEqual(await highlighted(page), ['diver:whale']);
    assert.equal(await page.locator('#atlas-depth-cursor').textContent(), '2,150 m');
    assert.equal(await page.evaluate(() => history.length), entriesBefore, 'The starting animal adds no history entry');
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'btn-view-depth', 'It takes no focus');
    assert.equal(await page.evaluate(() => localStorage.getItem('deepforagers.depthStart')), null, 'Test mode saves nothing');

    // Resizing keeps the open animal; closing it is final for this visit
    await page.setViewportSize({ width: 1000, height: 1000 });
    await page.waitForTimeout(200);
    assert.match(await cardTitle(page), /Sperm Whale/);
    await page.setViewportSize({ width: 834, height: 1194 });
    await page.waitForTimeout(450);
    await page.keyboard.press('Escape');
    assert.equal(await cardTitle(page), '');
    await page.locator('#btn-view-depth').click();
    assert.equal(await cardTitle(page), '', 'Choosing Depth again opens nothing new');

    const wrap = await boxOf(page, '#atlas-depth-wrap');
    // Stopping on another icon opens that one; stopping on open water closes the card
    const whale = await boxOf(page, WHALE);
    const mid = (b: { left: number; top: number; right: number; bottom: number }): [number, number] => [(b.left + b.right) / 2, (b.top + b.bottom) / 2];
    await page.mouse.move(...mid(whale));
    await page.waitForTimeout(150);
    await page.mouse.move(...mid(await boxOf(page, '[data-entry-id="diver:beaked_whale"]')), { steps: 8 });
    await page.waitForTimeout(200);
    assert.notDeepEqual(await highlighted(page), ['diver:whale'], 'The mouse stopped on another icon');
    await page.mouse.move(wrap.left + 60, wrap.bottom - 12, { steps: 8 });
    await page.waitForTimeout(500);
    assert.equal(await cardTitle(page), '', 'The card closes soon after the mouse stops elsewhere');

    // Back, Esc and the home button all return to the animal just left
    const ways: Record<string, () => Promise<unknown>> = {
      Back: () => page.goBack(),
      Esc: () => page.keyboard.press('Escape'),
      home: () => page.locator('#btn-brand').click(),
    };
    for (const [name, leave] of Object.entries(ways)) {
      await page.waitForTimeout(420);
      await launchFromDepth(page, GANNET);
      await page.waitForTimeout(420);
      await leave();
      await page.locator('#welcome-overlay:not(.hidden)').waitFor();
      assert.deepEqual(await highlighted(page), [GANNET], `${name}: the animal just left is highlighted`);
      assert.match(await cardTitle(page), /Gannet/, `${name}: its card is open`);
    }

    // The map keeps no card of the Depth view
    await page.locator('#btn-view-atlas').click();
    assert.equal(await isOpen(page, 'atlas-preview-card'), false);
    tablet.assertClean('[interaction] depth-preview tablet');
  } finally {
    await tablet.context.close();
  }
}

/** Outside test mode: the sperm whale first, then never the same animal twice in a row. */
async function assertStartingAnimalVaries(createSession: CreateSession, baseUrl: string): Promise<void> {
  const visitor = await createSession({ width: 1280, height: 800 });
  try {
    const { page } = visitor;
    await page.addInitScript(() => localStorage.setItem('deepforagers.quickTourSeen', '1'));
    let last = '';
    for (let visit = 0; visit < 4; visit++) {
      await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
      await page.locator('#btn-view-depth').click();
      const [id = ''] = await highlighted(page);
      if (visit === 0) assert.equal(id, 'diver:whale');
      assert.ok(id && id !== last, `Visit ${visit}: ${id} after ${last}`);
      assert.equal(await page.evaluate(() => localStorage.getItem('deepforagers.depthStart')), id);
      last = id;
    }
    // A search that hides every starting animal opens none
    await page.locator('#btn-view-atlas').click();
    await page.locator('#atlas-search-input').fill('narwhal');
    await page.locator('#btn-view-depth').click();
    assert.equal(await cardTitle(page), '');
    assert.equal(await page.evaluate(() => localStorage.getItem('deepforagers.depthStart')), last);
  } finally {
    await visitor.context.close();
  }
}

/** Phones: one icon highlighted, no card until a tap, also after turning the phone. */
async function assertPhoneOnlyHighlights(createSession: CreateSession, baseUrl: string): Promise<void> {
  const phone = await createSession({ width: 390, height: 844 });
  try {
    const { page } = phone;
    await openDepthView(page, baseUrl);
    for (const size of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(size);
      await page.waitForTimeout(250);
      assert.equal(await cardTitle(page), '', `No card opens by itself at ${size.width}x${size.height}`);
      assert.deepEqual(await highlighted(page), ['diver:whale']);
    }
    // A window made phone-sized: the open animal's group takes over the highlight
    await page.setViewportSize({ width: 834, height: 1194 });
    await page.locator('#atlas-depth-markers [data-entry-id="episode:dolphin_mud_ring"]').focus();
    await page.setViewportSize({ width: 390, height: 844 });
    // The tablet layout has no groups: the first one shows that the new layout is there, however busy the machine
    const group = page.locator('.depth-marker.is-cluster').first();
    await group.waitFor({ state: 'visible' });
    assert.deepEqual(await highlighted(page), [await group.getAttribute('data-cluster-id')]);

    // An animal inside a group: the group's icon is highlighted
    await page.goto(`${baseUrl}/?episode=dolphin_mud_ring&test=true`, { waitUntil: 'domcontentloaded' });
    await page.locator('#btn-brand').click();
    await page.locator('#btn-view-depth').click();
    const badge = page.locator('.depth-marker.is-cluster').first();
    await badge.click();
    await page.locator('#atlas-depth-panel .depth-marker').first().click();
    await page.waitForFunction(() => document.getElementById('welcome-overlay')!.classList.contains('hidden'));
    await page.goBack();
    await page.locator('#welcome-overlay:not(.hidden)').waitFor();
    assert.deepEqual(await highlighted(page), [await badge.getAttribute('data-cluster-id')]);
    assert.equal(await cardTitle(page), '');
    phone.assertClean('[interaction] depth-preview phone');
  } finally {
    await phone.context.close();
  }
}

/** Waits until fonts are loaded and every CSS transition has ended: a fixed wait is too short on a busy machine. */
export const settled = (page: Page): Promise<void> =>
  page.evaluate(async () => {
    const frame = (): Promise<void> => new Promise((done) => requestAnimationFrame(() => done()));
    await frame();
    await frame();
    await document.fonts.ready;
    await Promise.all(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished.catch(() => undefined)));
  });

/** Essential contract test for the Atlas `Depth` view: opens, has all 32 expeditions, card opens by mouse and touch, dive starts. */
export async function assertDepthColumnEssentialContract(
  createSession: CreateSession,
  baseUrl: string
): Promise<void> {
  const desktop = await createSession({ width: 1280, height: 720 });
  try {
    const { page } = desktop;
    await openDepthView(page, baseUrl);
    assert.equal(await page.locator('#btn-view-depth').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#atlas-depth-markers [data-entry-id]').count(), 32);

    // Mouse: hover opens the card, click launches the dive.
    await page.locator(WHALE).hover();
    await page.locator('#atlas-preview-card').waitFor({ state: 'visible' });
    await page.locator(WHALE).click();
    await page.waitForFunction(() => document.getElementById('welcome-overlay')!.classList.contains('hidden'));
    assert.match(page.url(), /diver=whale/);
    desktop.assertClean('[interaction] depth-column desktop essential');

    // Touch: first tap opens the card, second tap launches the dive.
    const phone = await desktop.context.browser()!.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: 'block',
    });
    try {
      const touch = await phone.newPage();
      await openDepthView(touch, baseUrl);
      await touch.locator(WHALE).tap();
      await touch.locator('#atlas-preview-card').waitFor({ state: 'visible' });
      assert.equal(await touch.locator('#welcome-overlay.hidden').count(), 0, 'The first tap must not launch');
      await touch.locator(WHALE).tap();
      await touch.waitForFunction(() => document.getElementById('welcome-overlay')!.classList.contains('hidden'));
      assert.match(touch.url(), /diver=whale/);
    } finally {
      await phone.close();
    }
  } finally {
    await desktop.context.close();
  }
}

/** Exhaustive contract test for the Atlas `Depth` view: fit, mouse, keyboard, search, touch, clusters and launching. */
export async function assertDepthColumnContract(
  createSession: CreateSession,
  baseUrl: string
): Promise<void> {
  const desktop = await createSession({ width: 1280, height: 720 });
  try {
    const { page } = desktop;
    await openDepthView(page, baseUrl);
    assert.equal(await page.locator('#btn-view-depth').getAttribute('aria-pressed'), 'true');
    // Same box as the map, and nothing around it moves when the view changes
    const boxes = async (view: string, panelId: string): Promise<unknown[]> => {
      await page.locator(`#btn-view-${view}`).click();
      await settled(page);
      return page.evaluate(
        (ids) => ids.map((id) => {
          const r = document.getElementById(id)!.getBoundingClientRect();
          return [r.left, r.top, r.width, r.height].map(Math.round);
        }),
        [panelId, 'atlas-stage', 'btn-view-depth', 'atlas-search-wrap', 'atlas-carousel']
      );
    };
    assert.deepEqual(await boxes('depth', 'atlas-depth-wrap'), await boxes('atlas', 'atlas-map-wrap'));
    await page.locator('#btn-view-depth').click();
    assert.equal(await page.locator('#atlas-depth-markers [data-entry-id]').count(), 32);

    // The sperm whale is open at the start. A pointer resting where an icon appears must not replace it
    const gannet = await page.locator('#atlas-depth-markers [data-entry-id="episode:gannet_plunge_dive"]').boundingBox();
    assert.ok(gannet);
    await page.mouse.move(gannet.x + 20, gannet.y + 20);
    await page.evaluate(() => {
      document.getElementById('btn-view-atlas')!.click();
      document.getElementById('btn-view-depth')!.click();
    });
    await page.waitForTimeout(250);
    assert.match(await cardTitle(page), /Sperm Whale/, 'Opening the view must not select the icon under the pointer');

    // The sliding highlight settles exactly on the chosen button
    for (const view of ['atlas', 'list', 'depth']) {
      await page.locator(`#btn-view-${view}`).click();
      await settled(page);
      const gap = await page.evaluate((id) => {
        const thumb = document.querySelector('.atlas-view-thumb')!.getBoundingClientRect();
        const button = document.getElementById(id)!.getBoundingClientRect();
        return Math.max(Math.abs(thumb.left - button.left), Math.abs(thumb.right - button.right));
      }, `btn-view-${view}`);
      assert.ok(gap < 1, `The highlight must sit on ${view}, off by ${gap}px`);
    }

    // Mouse: hover shows the card and depth; the card can be reached with the pointer
    await page.locator(WHALE).hover();
    await page.locator('#atlas-preview-card').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#atlas-depth-cursor').textContent(), '2,150 m');
    assert.match((await page.locator('#atlas-preview-card').textContent()) ?? '', /0–2,150 m • Midnight Zone/);
    await page.locator('#atlas-preview-card').hover();
    await page.waitForTimeout(260);
    assert.ok(await isOpen(page, 'atlas-preview-card'), 'The card must stay open under the pointer');

    // Keyboard: Tab goes shallowest first, Esc closes the card and keeps focus
    await page.mouse.move(2, 2);
    await page.locator('#btn-landing-explorer').focus();
    await page.keyboard.press('Tab');
    const focusedId = (): Promise<string | undefined> =>
      page.evaluate(() => (document.activeElement as HTMLElement).dataset.entryId);
    assert.equal(await focusedId(), 'episode:gannet_plunge_dive');
    assert.equal(await page.locator('#atlas-depth-cursor').textContent(), '+30 m');
    await page.keyboard.press('Escape');
    assert.equal(await isOpen(page, 'atlas-preview-card'), false);
    assert.equal(await focusedId(), 'episode:gannet_plunge_dive');

    // Arrows: left/right stay on the row, down goes deeper; ruler at once, card after a pause
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await page.keyboard.press('ArrowDown');
    assert.equal(await focusedId(), 'episode:gannet_plunge_dive', 'The first press lands on the shallowest icon');
    await page.keyboard.press('ArrowRight');
    assert.equal(await focusedId(), 'episode:gannet_plunge_dive', 'A row has real ends');
    const depths: number[] = [];
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('ArrowDown');
      depths.push(await page.evaluate(() => document.activeElement!.getBoundingClientRect().top));
    }
    assert.deepEqual(depths, [...depths].sort((a, b) => a - b), 'Down must always go deeper');
    assert.equal(await focusedId(), 'diver:beaked_whale');
    assert.equal(await page.locator('#atlas-depth-cursor').textContent(), '2,992 m');
    assert.equal(await isOpen(page, 'atlas-preview-card'), false, 'The card waits while keys are being pressed');
    await page.locator('#atlas-preview-card').waitFor({ state: 'visible', timeout: 2_000 });
    await page.keyboard.press('Escape');
    assert.equal(await focusedId(), 'diver:beaked_whale', 'Esc keeps your place');

    // The mouse previews another icon: the old focus ring hides, and Enter only brings it back
    const ring = (): Promise<string> =>
      page.locator('[data-entry-id="diver:beaked_whale"] .depth-marker-disc').evaluate((el) => getComputedStyle(el).boxShadow);
    await settled(page);
    const withRing = await ring();
    await page.locator('[data-entry-id="episode:barreleye_thief"]').hover();
    await settled(page);
    assert.notEqual(await ring(), withRing, 'Only one icon may look selected');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#welcome-overlay.hidden').count(), 0, 'Enter must not launch an icon that looks unselected');
    await settled(page);
    assert.equal(await ring(), withRing);

    // Tabbing in after the mouse has left still shows the ring
    await page.locator('[data-entry-id="episode:barreleye_thief"]').hover();
    await page.mouse.move(2, 2);
    await page.waitForTimeout(260);
    await page.locator('#btn-landing-explorer').focus();
    await page.keyboard.press('Tab');
    assert.equal(await focusedId(), 'episode:gannet_plunge_dive');
    assert.equal(await page.locator('#atlas-depth-wrap.is-mouse-preview').count(), 0, 'Tabbing in must show the focus ring');
    await page.keyboard.press('Escape');

    // Search dims misses in place
    const before = await page.locator(WHALE).boundingBox();
    await page.locator('#atlas-search-input').fill('narwhal');
    assert.deepEqual(await page.locator(WHALE).boundingBox(), before, 'Searching must not move icons');
    assert.ok(await page.locator(`${WHALE}.is-search-dimmed`).count());
    assert.equal(await page.locator('#atlas-depth-markers .is-search-match').count(), 1);
    await page.locator('#atlas-search-input').blur();
    for (const key of ['ArrowDown', 'ArrowDown', 'ArrowUp']) {
      await page.keyboard.press(key);
      assert.equal(await focusedId(), 'diver:narwhal', 'Arrows skip dimmed icons');
    }
    await page.locator('#btn-atlas-search-clear').click();

    // The map gets its preview card back
    await page.locator('#btn-view-atlas').click();
    assert.equal(await page.locator('#atlas-map-wrap #atlas-preview-card').count(), 1);
    await page.locator('#btn-view-depth').click();

    await page.locator(WHALE).click();
    await page.waitForFunction(() => document.getElementById('welcome-overlay')!.classList.contains('hidden'));
    assert.match(page.url(), /diver=whale/);
    desktop.assertClean('[interaction] depth-column desktop');

    // Touchscreen laptop: after a tap, the mouse still previews other icons
    const hybrid = await desktop.context.browser()!.newContext({
      viewport: { width: 1280, height: 720 },
      hasTouch: true,
      serviceWorkers: 'block',
    });
    try {
      const laptop = await hybrid.newPage();
      await openDepthView(laptop, baseUrl);
      await laptop.locator(WHALE).tap();
      await laptop.locator('#atlas-preview-card').waitFor({ state: 'visible' });
      await laptop.locator('[data-entry-id="episode:gannet_plunge_dive"]').hover();
      await laptop.waitForTimeout(100);
      assert.equal(await laptop.locator('#atlas-depth-cursor').textContent(), '+30 m', 'Hover must work after a tap');
    } finally {
      await hybrid.close();
    }

    const phone = await desktop.context.browser()!.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: 'block',
    });
    try {
      const touch = await phone.newPage();
      await openDepthView(touch, baseUrl);
      const sideways = await touch.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(sideways <= 0, `No sideways scroll on a phone, got ${sideways}`);

      // First tap previews, second tap launches
      await touch.locator(WHALE).tap();
      await touch.locator('#atlas-preview-card').waitFor({ state: 'visible' });
      await touch.waitForTimeout(300);
      assert.ok(await isOpen(touch, 'atlas-preview-card'), 'A tapped card stays open');
      assert.equal(await touch.locator('#welcome-overlay.hidden').count(), 0, 'The first tap must not launch');

      // Tap on open water closes the card and shows the depth label there
      const water = await openWaterPoint(touch);
      assert.ok(water, 'There is open water on screen beside the card');
      await touch.touchscreen.tap(water.x, water.y);
      assert.equal(await isOpen(touch, 'atlas-preview-card'), false, 'Tap on open water closes the card');
      assert.ok(await isOpen(touch, 'atlas-depth-cursor'), 'Tap on open water shows the depth label');
      const tapDepth = await touch.locator('#atlas-depth-cursor').textContent();
      assert.ok(tapDepth && tapDepth.length > 0, 'Depth label has text after tap');

      // Reset scroll to top so the scale rail and open water are squarely in the viewport
      await touch.evaluate(() => {
        const overlay = document.getElementById('welcome-overlay');
        if (overlay) overlay.scrollTop = 0;
      });
      const wrapBox = await boxOf(touch, '#atlas-depth-wrap');
      const visTop = Math.max(wrapBox.top, 0);

      // Slide on the left scale (52 px wide on phones): real touch input moves label, page does not scroll
      const railTouchAction = await touch.locator('#atlas-depth-scale .atlas-depth-rail').evaluate((el) => getComputedStyle(el).touchAction);
      assert.equal(railTouchAction, 'none', 'Scale rail element prevents scroll during touch scrub');
      const cdp = await phone.newCDPSession(touch);
      const touchDrag = async (x: number, y0: number, y1: number, steps = 10): Promise<void> => {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x, y: y0 }],
        });
        for (let i = 1; i <= steps; i++) {
          const y = y0 + ((y1 - y0) * i) / steps;
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: [{ x, y }],
          });
          await touch.waitForTimeout(16);
        }
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchEnd',
          touchPoints: [],
        });
        await touch.waitForTimeout(40);
      };
      const scrollBefore = await touch.evaluate(() => document.querySelector('#welcome-overlay')?.scrollTop ?? window.scrollY);
      const scaleX = wrapBox.left + 20;
      await touchDrag(scaleX, visTop + 80, visTop + 340);
      assert.ok(await isOpen(touch, 'atlas-depth-cursor'), 'Depth label stays visible after sliding on the scale');
      const slideDepth = await touch.locator('#atlas-depth-cursor').textContent();
      assert.ok(slideDepth && slideDepth !== tapDepth, `Slide on scale moves depth label (${tapDepth} -> ${slideDepth})`);
      const scrollAfter = await touch.evaluate(() => document.querySelector('#welcome-overlay')?.scrollTop ?? window.scrollY);
      assert.equal(scrollAfter, scrollBefore, 'Slide on scale does not scroll the page');

      // Drag on open water scrolls the page and does not update the depth label
      await touchDrag(wrapBox.right - 20, visTop + 380, visTop + 120);
      const waterScrollAfter = await touch.evaluate(() => document.querySelector('#welcome-overlay')?.scrollTop ?? window.scrollY);
      assert.ok(waterScrollAfter > scrollBefore + 20, `Drag on open water scrolls the page (${scrollBefore} -> ${waterScrollAfter})`);
      assert.equal(await touch.locator('#atlas-depth-cursor').textContent(), slideDepth, 'Drag on water does not update depth label');
      await touch.evaluate(() => {
        const overlay = document.getElementById('welcome-overlay');
        if (overlay) overlay.scrollTop = 0;
      });

      // Crowded depths open as a group; Esc unwinds card, then group, then returns focus to the badge
      const badge = touch.locator('.depth-marker.is-cluster').first();
      await badge.tap();
      const members = touch.locator('#atlas-depth-panel .depth-marker');
      assert.equal(await members.count(), Number(await badge.locator('.depth-cluster-count').textContent()));
      await members.first().tap();
      await touch.locator('#atlas-preview-card').waitFor({ state: 'visible' });
      await touch.keyboard.press('Escape');
      assert.equal(await isOpen(touch, 'atlas-preview-card'), false);
      assert.ok(await isOpen(touch, 'atlas-depth-panel'));
      await touch.waitForTimeout(420);
      await touch.keyboard.press('Escape');
      assert.equal(await isOpen(touch, 'atlas-depth-panel'), false);
      assert.ok(await badge.evaluate((el) => el === document.activeElement), 'Focus returns to the group badge');

      // Arrow keys move around inside an open group
      await badge.focus();
      await touch.keyboard.press('Enter');
      const focusedIndex = (): Promise<number> =>
        members.evaluateAll((els) => els.indexOf(document.activeElement as HTMLElement));
      assert.equal(await focusedIndex(), 0);
      await touch.keyboard.press('ArrowRight');
      assert.equal(await focusedIndex(), 1);
      await touch.waitForTimeout(420);
      await touch.keyboard.press('Escape');

      // A search shows only matching members
      await touch.locator('#atlas-search-input').fill('dolphin');
      assert.equal(await badge.locator('.depth-cluster-count').textContent(), '1');
      await badge.tap();
      assert.equal(await members.count(), 1);
      await members.first().tap();
      assert.equal(await touch.locator('#welcome-overlay.hidden').count(), 0);
      await members.first().tap();
      await touch.waitForFunction(() => document.getElementById('welcome-overlay')!.classList.contains('hidden'));
      assert.match(touch.url(), /episode=dolphin_mud_ring/);
    } finally {
      await phone.close();
    }
  } finally {
    await desktop.context.close();
  }
}
