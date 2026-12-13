const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await context.addInitScript(() => localStorage.setItem('deepforagers.voiceQaEnabled', 'true'));
  const page = await context.newPage();
  await page.goto('http://localhost:8124/?episode=sailfish_invisible_sword', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.getElementById('kame-hold-hint')?.classList.contains('hidden'), null, { timeout: 20000 });
  console.log(JSON.stringify(await page.evaluate(() => {
    const out = []; let el = document.getElementById('kame-hold-hint').parentElement;
    while (el && el !== document.body) { const cs = getComputedStyle(el); const b = el.getBoundingClientRect(); out.push({ sel: el.id || el.className, overflow: cs.overflow, top: Math.round(b.top), contain: cs.contain }); el = el.parentElement; }
    const h = document.getElementById('kame-hold-hint').getBoundingClientRect();
    const top = document.elementFromPoint(h.x + h.width / 2, h.y + 6);
    return { chain: out, hintTop: Math.round(h.top), elementAtHintTextTop: top?.id || top?.className };
  })));
  await browser.close();
})();
