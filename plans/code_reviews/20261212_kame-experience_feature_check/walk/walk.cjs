const { chromium } = require('playwright');
const fs = require('fs');
const BASE = 'http://localhost:8124';
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const results = [];
const log = (k, v) => { results.push({ k, v }); console.log(k, JSON.stringify(v)); };

const VIEWPORTS = [
  { name: 'desktop-1280x800', width: 1280, height: 800, mobile: false },
  { name: 'phone-390x844', width: 390, height: 844, mobile: true },
  { name: 'phone-412x915', width: 412, height: 915, mobile: true },
  { name: 'landscape-844x390', width: 844, height: 390, mobile: true },
];

const STAGE = { '#263842': 'hatchling', '#5f7440': 'juvenile', '#2f8f6a': 'adult', '#277c5c': 'elder' };

async function dockInfo(page) {
  return page.evaluate((STAGE) => {
    const r = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || el.classList.contains('hidden')) return { hidden: true };
      const b = el.getBoundingClientRect();
      return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
    };
    const icon = document.getElementById('story-archive-icon')?.innerHTML ?? '';
    let stage = 'unknown';
    for (const [c, s] of Object.entries(STAGE)) if (icon.includes(c)) stage = s;
    const title = document.getElementById('story-title');
    const tcs = title ? getComputedStyle(title) : null;
    return {
      card: r('#story-card') ?? r('.story-card'),
      kame: r('#btn-story-archive'),
      count: r('#story-archive-count'),
      mic: r('#kame-mic-badge'),
      voiceCount: r('#kame-voice-count'),
      hint: r('#kame-hold-hint'),
      title: title ? { text: title.textContent, lines: tcs ? Math.round(title.getBoundingClientRect().height / parseFloat(tcs.lineHeight || '16')) : null, overflow: title.scrollHeight > title.clientHeight + 1 } : null,
      stage,
      phase: document.getElementById('story-phase')?.textContent,
      kameLabel: document.getElementById('btn-story-archive')?.getAttribute('aria-label'),
      kameTitle: document.getElementById('btn-story-archive')?.getAttribute('title'),
      disabled: document.getElementById('btn-story-archive')?.disabled,
    };
  }, STAGE);
}

function overlap(a, b) {
  if (!a || !b || a.hidden || b.hidden) return 0;
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

async function start(browser, vp, { voice = false, reduced = false, query = '/?episode=sailfish_invisible_sword' } = {}) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.mobile, hasTouch: vp.mobile,
    permissions: voice ? ['microphone'] : [],
  });
  const liveTokenCalls = [];
  const errors = [];
  await context.route('**/api/live-token', (route) => { liveTokenCalls.push(Date.now()); route.abort(); });
  await context.route('**/api/chat', (route) => route.abort());
  if (voice) {
    await context.addInitScript(() => {
      localStorage.setItem('deepforagers.voiceQaEnabled', 'true');
    });
  }
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(BASE + query, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.getElementById('welcome-overlay')?.classList.contains('hidden'), null, { timeout: 20000 });
  await page.waitForFunction(() => !document.getElementById('btn-story-archive')?.disabled, null, { timeout: 20000 });
  await page.waitForTimeout(800);
  return { context, page, liveTokenCalls, errors };
}

async function shotDock(page, file) {
  const card = await page.$('.story-card') || await page.$('#story-card');
  const b = card ? await card.boundingBox() : null;
  if (b) {
    const vp = page.viewportSize();
    const y = Math.max(0, b.y - 60);
    await page.screenshot({ path: `${OUT}/${file}`, clip: { x: 0, y, width: vp.width, height: Math.min(vp.height - y, b.height + 80) } });
  } else {
    await page.screenshot({ path: `${OUT}/${file}` });
  }
}

async function kameCenter(page) {
  const b = await (await page.$('#btn-story-archive')).boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  for (const vp of VIEWPORTS) {
    // ---------- A: fresh profile (voice locked) ----------
    {
      const { context, page, liveTokenCalls, errors } = await start(browser, vp);
      const d0 = await dockInfo(page);
      log(`${vp.name} locked dock`, d0);
      await shotDock(page, `${vp.name}-01-dock-locked.png`);
      // chapters 1..4 then back to 1
      const chapterInfo = [];
      for (const k of ['1', '2', '3', '4', '1']) {
        await page.keyboard.press(k);
        await page.waitForTimeout(2200);
        const d = await dockInfo(page);
        chapterInfo.push({ key: k, cardH: d.card?.h, cardY: d.card?.y, titleLines: d.title?.lines, titleOverflow: d.title?.overflow, title: d.title?.text, stage: d.stage, count: d.count, kame: d.kame });
        await shotDock(page, `${vp.name}-02-chapter-key${k}${chapterInfo.length === 5 ? '-back' : ''}.png`);
      }
      log(`${vp.name} chapters`, chapterInfo);
      // tap Kame
      let c = await kameCenter(page);
      if (vp.mobile) await page.touchscreen.tap(c.x, c.y); else await page.mouse.click(c.x, c.y);
      await page.waitForTimeout(700);
      const drawer = await page.evaluate(() => ({
        open: !document.getElementById('gemini-drawer')?.classList.contains('hidden'),
        eyebrow: document.getElementById('gemini-eyebrow-text')?.textContent,
        meta: document.getElementById('gemini-entity-meta')?.textContent,
        footer: document.getElementById('gemini-footer')?.textContent,
        paperFooter: document.querySelector('.story-paper-footer')?.textContent,
        placeholder: document.getElementById('gemini-chat-input')?.placeholder,
        sendMicMode: document.getElementById('btn-gemini-send')?.classList.contains('is-mic-mode'),
        sendRect: (() => { const b = document.getElementById('btn-gemini-send')?.getBoundingClientRect(); return b ? [Math.round(b.width), Math.round(b.height)] : null; })(),
      }));
      log(`${vp.name} tap-locked drawer`, drawer);
      await page.screenshot({ path: `${OUT}/${vp.name}-03-tap-chat-open.png` });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      // hold locked (700ms) -> should act like tap
      c = await kameCenter(page);
      await page.mouse.move(c.x, c.y); await page.mouse.down();
      await page.waitForTimeout(200);
      const ringLocked = await page.evaluate(() => document.getElementById('btn-story-archive')?.classList.contains('is-pressing'));
      await page.waitForTimeout(500);
      await page.mouse.up();
      await page.waitForTimeout(600);
      const afterLockedHold = await page.evaluate(() => !document.getElementById('gemini-drawer')?.classList.contains('hidden'));
      log(`${vp.name} locked hold`, { ringWhilePressing: ringLocked, drawerOpenAfterRelease: afterLockedHold, liveTokenCalls: liveTokenCalls.length });
      if (afterLockedHold) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
      // K key tap
      if (!vp.mobile || vp.name.startsWith('landscape')) {
        await page.keyboard.press('k');
        await page.waitForTimeout(600);
        const kOpen = await page.evaluate(() => !document.getElementById('gemini-drawer')?.classList.contains('hidden'));
        // type k in chat input: must type, not close
        let typed = null;
        if (kOpen) {
          await page.click('#gemini-chat-input');
          await page.keyboard.type('kk');
          typed = await page.evaluate(() => ({ value: document.getElementById('gemini-chat-input')?.value, open: !document.getElementById('gemini-drawer')?.classList.contains('hidden'), sendMicMode: document.getElementById('btn-gemini-send')?.classList.contains('is-mic-mode'), sendDisabled: document.getElementById('btn-gemini-send')?.disabled }));
          await page.screenshot({ path: `${OUT}/${vp.name}-04-k-open-typed.png` });
          await page.evaluate(() => (document.activeElement)?.blur());
          await page.keyboard.press('k');
          await page.waitForTimeout(500);
        }
        const kClosed = await page.evaluate(() => document.getElementById('gemini-drawer')?.classList.contains('hidden'));
        log(`${vp.name} K key`, { kOpen, typed, kClosedAfterSecondK: kClosed });
      }
      // shortcuts help
      if (vp.name.startsWith('desktop')) {
        const help = await page.evaluate(() => Array.from(document.querySelectorAll('.shortcut-row')).map((r) => r.textContent.trim()));
        log('shortcuts help rows', help.filter((t) => /gemini|kame|^G|^V|voice/i.test(t)));
      }
      // creature card
      try {
        await page.keyboard.press('Escape');
        let found = null;
        const vpS = page.viewportSize();
        outer: for (let y = 80; y <= vpS.height - 150; y += 30) {
          for (let x = 40; x <= vpS.width - 40; x += 30) {
            await page.mouse.move(x, y);
            if (await page.evaluate(() => document.getElementById('ocean-canvas')?.classList.contains('can-click'))) { found = { x, y }; break outer; }
          }
        }
        if (found) {
          if (vp.mobile) await page.touchscreen.tap(found.x, found.y); else await page.mouse.click(found.x, found.y);
          await page.waitForTimeout(800);
          const fact = await page.evaluate(() => {
            const bar = document.getElementById('fact-ask-bar');
            const btn = document.getElementById('btn-fact-ask-send');
            const b = btn?.getBoundingClientRect();
            return {
              popupOpen: !document.getElementById('fact-popup')?.classList.contains('hidden'),
              barHidden: bar?.classList.contains('hidden'),
              badge: document.querySelector('#fact-ask-bar .gemini-badge')?.textContent?.trim(),
              placeholder: document.getElementById('fact-ask-input')?.placeholder,
              btnSize: b ? [Math.round(b.width), Math.round(b.height)] : null,
              btnMic: btn?.classList.contains('is-mic-mode'), btnDisabled: btn?.disabled,
            };
          });
          log(`${vp.name} fact card`, fact);
          await page.screenshot({ path: `${OUT}/${vp.name}-05-fact-card.png` });
          // open chat from creature via "3 quick ideas"
          const qb = await page.$('#btn-fact-open-drawer');
          if (qb && await qb.isVisible()) {
            await qb.click();
            await page.waitForTimeout(700);
            const dr = await page.evaluate(() => ({
              eyebrow: document.getElementById('gemini-eyebrow-text')?.textContent,
              name: document.getElementById('gemini-entity-name')?.textContent,
              footer: document.getElementById('gemini-footer')?.textContent,
              footerVisible: !document.getElementById('gemini-footer')?.classList.contains('hidden'),
            }));
            log(`${vp.name} chat from creature`, dr);
            await page.screenshot({ path: `${OUT}/${vp.name}-06-chat-from-creature.png` });
            await page.keyboard.press('Escape');
          }
        } else log(`${vp.name} fact card`, 'no clickable creature found');
      } catch (e) { log(`${vp.name} fact card error`, String(e)); }
      log(`${vp.name} errors (locked)`, errors);
      await context.close();
    }
    // ---------- B: voice unlocked ----------
    {
      const { context, page, liveTokenCalls, errors } = await start(browser, vp, { voice: true });
      await page.waitForTimeout(300);
      const d = await dockInfo(page);
      log(`${vp.name} voice-on dock`, { ...d, micCountOverlapPx: overlap(d.mic, d.count), hintKameOverlap: overlap(d.hint, d.kame) });
      await shotDock(page, `${vp.name}-07-dock-voice-on-hint.png`);
      await page.waitForTimeout(3500);
      await shotDock(page, `${vp.name}-08-dock-voice-on-mic-badge.png`);
      // tap -> must not hit live-token
      let c = await kameCenter(page);
      const before = liveTokenCalls.length;
      if (vp.mobile) await page.touchscreen.tap(c.x, c.y); else await page.mouse.click(c.x, c.y);
      await page.waitForTimeout(800);
      const tapRes = await page.evaluate(() => ({ open: !document.getElementById('gemini-drawer')?.classList.contains('hidden'), meta: document.getElementById('gemini-entity-meta')?.textContent, sendMic: document.getElementById('btn-gemini-send')?.classList.contains('is-mic-mode') }));
      log(`${vp.name} voice-on tap`, { ...tapRes, liveTokenCallsFromTap: liveTokenCalls.length - before });
      await page.screenshot({ path: `${OUT}/${vp.name}-09-voice-on-tap-chat.png` });
      // tap the empty chat mic/send button (R4-style check)
      const b2 = liveTokenCalls.length;
      const sb = await (await page.$('#btn-gemini-send')).boundingBox();
      if (sb) {
        await page.mouse.click(sb.x + sb.width / 2, sb.y + sb.height / 2);
        await page.waitForTimeout(1500);
        log(`${vp.name} chat mic tap`, { liveTokenCallsFromChatMicTap: liveTokenCalls.length - b2, notice: await page.evaluate(() => document.getElementById('gemini-voice-answer')?.textContent) });
        await page.screenshot({ path: `${OUT}/${vp.name}-10-chat-mic-tap.png` });
      }
      await page.keyboard.press('Escape'); await page.waitForTimeout(300);
      await page.keyboard.press('Escape'); await page.waitForTimeout(500);
      // hold: capture ring mid-way
      c = await kameCenter(page);
      const b3 = liveTokenCalls.length;
      await page.mouse.move(c.x, c.y); await page.mouse.down();
      await page.waitForTimeout(150);
      await shotDock(page, `${vp.name}-11-hold-ring-150ms.png`);
      const pressing = await page.evaluate(() => document.getElementById('btn-story-archive')?.classList.contains('is-pressing'));
      await page.waitForTimeout(450);
      await shotDock(page, `${vp.name}-12-hold-600ms.png`);
      const holdState = await page.evaluate(() => ({ voiceState: document.querySelector('.story-card')?.dataset.voiceState, qaBadge: document.getElementById('voice-qa-badge')?.textContent, qaVisible: !document.getElementById('voice-qa-panel')?.classList.contains('hidden') }));
      await page.mouse.up();
      await page.waitForTimeout(1200);
      const afterHold = await page.evaluate(() => ({ drawerOpen: !document.getElementById('gemini-drawer')?.classList.contains('hidden'), qa: document.getElementById('voice-qa-question')?.textContent, qaVisible: !document.getElementById('voice-qa-panel')?.classList.contains('hidden') }));
      await shotDock(page, `${vp.name}-13-after-hold-release.png`);
      log(`${vp.name} voice-on hold`, { pressingAt150: pressing, holdState, afterHold, liveTokenCallsFromHold: liveTokenCalls.length - b3 });
      log(`${vp.name} errors (voice)`, errors);
      await context.close();
    }
  }
  // ---------- C: reduced motion ----------
  {
    const vp = VIEWPORTS[1];
    const { context, page, errors } = await start(browser, vp, { reduced: true });
    const seq = [];
    for (const k of ['2', '3']) {
      await page.keyboard.press(k);
      for (const t of [100, 300, 700]) {
        await page.waitForTimeout(t === 100 ? 100 : t - (t === 300 ? 100 : 300));
        const st = await page.evaluate(() => ({ flipping: document.getElementById('story-archive-icon')?.classList.contains('is-flipping-mid'), ventral: /ventral|belly/i.test(document.getElementById('story-archive-icon')?.innerHTML ?? '') }));
        seq.push({ k, t, ...st });
      }
      await shotDock(page, `reduced-motion-${vp.name}-key${k}.png`);
    }
    log('reduced-motion flip samples', seq);
    log('reduced errors', errors);
    await context.close();
  }
  // ---------- D: motion flip sample (desktop) ----------
  {
    const vp = VIEWPORTS[0];
    const { context, page } = await start(browser, vp);
    await page.keyboard.press('3');
    const seq = [];
    for (let t = 0; t < 1500; t += 150) {
      const st = await page.evaluate(() => ({ flipping: document.getElementById('story-archive-icon')?.classList.contains('is-flipping-mid'), html: (document.getElementById('story-archive-icon')?.innerHTML ?? '').length }));
      seq.push({ t, ...st });
      if (t === 450) await shotDock(page, `desktop-flip-ventral-450ms.png`);
      await page.waitForTimeout(150);
    }
    log('motion flip samples', seq);
    await context.close();
  }
  fs.writeFileSync(`${OUT}/walk-results.json`, JSON.stringify(results, null, 2));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
