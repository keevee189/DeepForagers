const { chromium } = require('playwright');
const OUT = process.argv[2];
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true });
  for (const vp of [{ n: 'phone-390x844', w: 390, h: 844, m: true }, { n: 'desktop-1280x800', w: 1280, h: 800, m: false }]) {
    const context = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, isMobile: vp.m, hasTouch: vp.m, deviceScaleFactor: 2 });
    await context.addInitScript(() => localStorage.setItem('deepforagers.voiceQaEnabled', 'true'));
    const page = await context.newPage();
    await page.goto('http://localhost:8124/?episode=sailfish_invisible_sword', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !document.getElementById('kame-hold-hint')?.classList.contains('hidden'), null, { timeout: 20000 });
    await page.waitForTimeout(400);
    const info = await page.evaluate(() => { const h = document.getElementById('kame-hold-hint'); const cs = getComputedStyle(h); const b = h.getBoundingClientRect(); return { text: h.textContent, color: cs.color, bg: cs.backgroundColor, bgImg: cs.backgroundImage, opacity: cs.opacity, rect: [b.x, b.y, b.width, b.height], fontSize: cs.fontSize }; });
    console.log(vp.n, JSON.stringify(info));
    await page.screenshot({ path: `${OUT}/${vp.n}-19-first-time-hint-2x.png`, clip: { x: Math.max(0, info.rect[0] - 140), y: info.rect[1] - 20, width: Math.min(vp.w - Math.max(0, info.rect[0] - 140), 400), height: 150 } });
    await context.close();
  }
  await browser.close();
})();
