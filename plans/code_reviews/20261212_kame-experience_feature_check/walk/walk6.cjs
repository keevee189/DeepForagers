const { chromium } = require('playwright');
const OUT = process.argv[2];
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, permissions: ['microphone'] });
  await context.route('**/api/live-token', () => {});
  await context.addInitScript(() => {
    localStorage.setItem('deepforagers.voiceQaEnabled', 'true');
    localStorage.setItem('deepforagers.kameHoldHintShown', 'true');
    const orig = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    // Simulate the first-ever permission prompt: the user takes 1.5 s to click Allow.
    navigator.mediaDevices.getUserMedia = (c) => new Promise((res, rej) => setTimeout(() => orig(c).then(res, rej), 1500));
  });
  const page = await context.newPage();
  await page.goto('http://localhost:8124/?episode=sailfish_invisible_sword', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.getElementById('btn-story-archive')?.disabled, null, { timeout: 20000 });
  await page.waitForTimeout(1200);
  const b = await (await page.$('#btn-story-archive')).boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down(); await page.waitForTimeout(600); await page.mouse.up();   // let go while the "prompt" is open
  const s = [];
  for (const t of [500, 2000, 6000]) {
    await page.waitForTimeout(t - (s.length ? [500, 2000, 6000][s.length - 1] : 0));
    s.push({ tAfterRelease: t, badge: await page.evaluate(() => document.getElementById('voice-qa-badge')?.textContent), panel: await page.evaluate(() => !document.getElementById('voice-qa-panel')?.classList.contains('hidden')), holding: await page.evaluate(() => document.getElementById('btn-story-archive')?.classList.contains('is-holding')) });
  }
  console.log(JSON.stringify(s));
  await page.screenshot({ path: `${OUT}/phone-390x844-20-R5-listening-after-release.png`, clip: { x: 0, y: 640, width: 390, height: 204 } });
  await browser.close();
})();
