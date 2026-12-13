const { chromium } = require('playwright');
const BASE = 'http://localhost:8124';
const OUT = process.argv[2];
const log = (k, v) => console.log(k, JSON.stringify(v));
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  for (const vp of [{ name: 'desktop-1280x800', width: 1280, height: 800, mobile: false }]) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, permissions: ['microphone'] });
    await context.route('**/api/live-token', () => { /* hang: keep phase in holding */ });
    await context.route('**/api/chat', (r) => r.abort());
    await context.addInitScript(() => localStorage.setItem('deepforagers.voiceQaEnabled', 'true'));
    const page = await context.newPage();
    await page.goto(BASE + '/?diver=whale', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.getElementById('welcome-overlay')?.classList.contains('hidden'), null, { timeout: 20000 });
    await page.waitForTimeout(1500);
    // Control: Kame hold release
    const kb = await (await page.$('#btn-story-archive')).boundingBox();
    await page.mouse.move(kb.x + kb.width / 2, kb.y + kb.height / 2);
    await page.mouse.down(); await page.waitForTimeout(700);
    const kHold = await page.evaluate(() => document.getElementById('voice-qa-badge')?.textContent);
    await page.screenshot({ path: `${OUT}/${vp.name}-17-kame-holding-listening.png` });
    await page.mouse.up(); await page.waitForTimeout(400);
    const kAfter = await page.evaluate(() => ({ badge: document.getElementById('voice-qa-badge')?.textContent, q: document.getElementById('voice-qa-question')?.textContent }));
    log('kame hold control', { during: kHold, after: kAfter });
    await page.waitForTimeout(3000);
    // fact card mic
    let pt = null;
    for (let y = 100; y <= 640 && !pt; y += 25) for (let x = 30; x <= 1250; x += 25) { await page.mouse.move(x, y); if (await page.evaluate(() => document.getElementById('ocean-canvas')?.classList.contains('can-click'))) { pt = { x, y }; break; } }
    await page.mouse.click(pt.x, pt.y); await page.waitForTimeout(900);
    await page.evaluate(() => {
      window.__ev = [];
      const btn = document.getElementById('btn-fact-ask-send');
      ['pointerup', 'lostpointercapture', 'gotpointercapture'].forEach((t) => btn.addEventListener(t, () => window.__ev.push('btn:' + t)));
      document.addEventListener('pointerup', (e) => window.__ev.push('doc:pointerup@' + (e.target.id || e.target.className)), true);
    });
    const fb = await (await page.$('#btn-fact-ask-send')).boundingBox();
    await page.mouse.move(fb.x + fb.width / 2, fb.y + fb.height / 2);
    await page.mouse.down(); await page.waitForTimeout(700);
    const during = await page.evaluate(() => document.getElementById('gemini-voice-answer')?.textContent);
    await page.mouse.up(); await page.waitForTimeout(600);
    const after = await page.evaluate(() => ({ status: document.getElementById('gemini-voice-answer')?.textContent, statusVisible: !document.getElementById('gemini-voice-status')?.classList.contains('hidden'), ev: window.__ev }));
    await page.screenshot({ path: `${OUT}/${vp.name}-18-fact-mic-after-release.png` });
    log('fact mic hold', { during, after });
    await page.waitForTimeout(2500);
    log('fact mic +2.5s', await page.evaluate(() => ({ status: document.getElementById('gemini-voice-answer')?.textContent, statusVisible: !document.getElementById('gemini-voice-status')?.classList.contains('hidden') })));
    await context.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
