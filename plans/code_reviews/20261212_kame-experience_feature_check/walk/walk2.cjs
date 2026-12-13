const { chromium } = require('playwright');
const BASE = 'http://localhost:8124';
const OUT = process.argv[2];
const log = (k, v) => console.log(k, JSON.stringify(v));

async function start(browser, vp, query, voice) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.mobile, hasTouch: vp.mobile, permissions: voice ? ['microphone'] : [] });
  const live = [];
  await context.route('**/api/live-token', (r) => { live.push(1); r.abort(); });
  await context.route('**/api/chat', (r) => r.abort());
  if (voice) await context.addInitScript(() => localStorage.setItem('deepforagers.voiceQaEnabled', 'true'));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(BASE + query, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.getElementById('welcome-overlay')?.classList.contains('hidden'), null, { timeout: 20000 });
  await page.waitForTimeout(1500);
  return { context, page, live, errors };
}

async function findCreature(page) {
  const vp = page.viewportSize();
  for (let y = 100; y <= vp.height - 160; y += 25) {
    for (let x = 30; x <= vp.width - 30; x += 25) {
      await page.mouse.move(x, y);
      if (await page.evaluate(() => document.getElementById('ocean-canvas')?.classList.contains('can-click'))) return { x, y };
    }
  }
  return null;
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  // 1) flip timing measured in-page
  {
    const { context, page } = await start(browser, { width: 1280, height: 800, mobile: false }, '/?episode=sailfish_invisible_sword');
    await page.evaluate(() => {
      const el = document.getElementById('story-archive-icon');
      window.__flipLog = [];
      const t0 = performance.now();
      window.__t0 = () => { window.__flipLog = []; window.__start = performance.now(); };
      new MutationObserver(() => {
        window.__flipLog.push({ t: Math.round(performance.now() - (window.__start ?? t0)), cls: el.className, len: el.innerHTML.length, ventral: /#f[0-9a-f]{5}|belly/i.test(el.innerHTML) && el.innerHTML.length < 1500 });
      }).observe(el, { attributes: true, childList: true, subtree: false });
    });
    await page.evaluate(() => window.__t0());
    await page.keyboard.press('2');
    await page.waitForTimeout(2500);
    log('flip timeline (ch1->ch2)', await page.evaluate(() => window.__flipLog));
    await context.close();
  }
  // 2) creature card, desktop + phone, voice on and off
  for (const vp of [{ name: 'desktop-1280x800', width: 1280, height: 800, mobile: false }, { name: 'phone-390x844', width: 390, height: 844, mobile: true }]) {
    for (const voice of [false, true]) {
      const { context, page, live, errors } = await start(browser, vp, '/?diver=whale', voice);
      const pt = await findCreature(page);
      if (!pt) { log(`${vp.name} voice=${voice} creature`, 'none found'); await context.close(); continue; }
      if (vp.mobile) await page.touchscreen.tap(pt.x, pt.y); else await page.mouse.click(pt.x, pt.y);
      await page.waitForTimeout(900);
      const fact = await page.evaluate(() => {
        const btn = document.getElementById('btn-fact-ask-send');
        const b = btn?.getBoundingClientRect();
        const pop = document.getElementById('fact-popup')?.getBoundingClientRect();
        return {
          open: !document.getElementById('fact-popup')?.classList.contains('hidden'),
          name: document.querySelector('#fact-popup h3, #fact-name, .fact-name')?.textContent,
          badge: document.querySelector('#fact-ask-bar .gemini-badge')?.textContent?.trim(),
          badgeIcon: (document.getElementById('fact-kame-icon')?.innerHTML ?? '').length > 0,
          placeholder: document.getElementById('fact-ask-input')?.placeholder,
          btn: b ? [Math.round(b.width), Math.round(b.height)] : null,
          mic: btn?.classList.contains('is-mic-mode'), disabled: btn?.disabled,
          popup: pop ? [Math.round(pop.x), Math.round(pop.y), Math.round(pop.width), Math.round(pop.height)] : null,
        };
      });
      log(`${vp.name} voice=${voice} fact card`, fact);
      await page.screenshot({ path: `${OUT}/${vp.name}-14-fact-card-voice-${voice ? 'on' : 'off'}.png` });
      if (!voice) {
        await page.fill('#fact-ask-input', 'How deep can it dive?');
        await page.waitForTimeout(200);
        const typed = await page.evaluate(() => ({ mic: document.getElementById('btn-fact-ask-send')?.classList.contains('is-mic-mode'), disabled: document.getElementById('btn-fact-ask-send')?.disabled }));
        log(`${vp.name} fact typed`, typed);
        await page.click('#btn-fact-open-drawer');
        await page.waitForTimeout(800);
        log(`${vp.name} chat from creature`, await page.evaluate(() => ({
          eyebrow: document.getElementById('gemini-eyebrow-text')?.textContent,
          name: document.getElementById('gemini-entity-name')?.textContent,
          footer: document.getElementById('gemini-footer')?.textContent,
          footerShown: !document.getElementById('gemini-footer')?.classList.contains('hidden'),
          chips: Array.from(document.querySelectorAll('#gemini-starter-chips button')).map((b) => b.textContent),
        })));
        await page.screenshot({ path: `${OUT}/${vp.name}-15-chat-from-creature.png` });
      } else {
        // hold the fact-card mic 700ms: does pointer capture survive the card hiding?
        const b = await (await page.$('#btn-fact-ask-send')).boundingBox();
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
        await page.mouse.down();
        await page.waitForTimeout(100);
        const mid = await page.evaluate(() => ({
          factHidden: document.getElementById('fact-popup')?.classList.contains('hidden'),
          drawerOpen: !document.getElementById('gemini-drawer')?.classList.contains('hidden'),
          eyebrow: document.getElementById('gemini-eyebrow-text')?.textContent,
          name: document.getElementById('gemini-entity-name')?.textContent,
        }));
        await page.screenshot({ path: `${OUT}/${vp.name}-16-fact-mic-hold.png` });
        await page.mouse.up();
        await page.waitForTimeout(800);
        log(`${vp.name} fact mic hold`, { mid, liveTokenCalls: live.length, voiceStatus: await page.evaluate(() => document.getElementById('gemini-voice-answer')?.textContent) });
      }
      log(`${vp.name} voice=${voice} errors`, errors);
      await context.close();
    }
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
