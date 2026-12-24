import assert from 'node:assert/strict';
import type { Page } from 'playwright';

/**
 * Contract test for `hud-shrink-panels`:
 * Launch Hero Diver at 1280×800 → all 4 panels open → auto-shrink together at ~5 s →
 * expand vitals manually → replay (`R`) preserves vitals expanded and globe shrunk.
 */
export async function assertHudPanelsContract(page: Page, baseUrl: string): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${baseUrl}/?diver=whale&test=true`, { waitUntil: 'domcontentloaded' });
  await page.locator('#app:not(.is-onboarding)').waitFor({ state: 'visible', timeout: 10_000 });

  // All 4 panels start open on a fresh launch.
  const initialCompact = await page.evaluate(() => {
    const cl = document.getElementById('app')?.classList;
    return {
      globe: cl?.contains('globe-compact') ?? false,
      mission: cl?.contains('mission-compact') ?? false,
      depth: cl?.contains('depth-compact') ?? false,
      vitals: cl?.contains('vitals-compact') ?? false,
    };
  });
  assert.deepEqual(initialCompact, { globe: false, mission: false, depth: false, vitals: false });

  // Auto-shrink together after ~5.0 s of unpaused real time.
  await page.waitForFunction(
    () => {
      const cl = document.getElementById('app')?.classList;
      return Boolean(
        cl?.contains('globe-compact') &&
          cl?.contains('mission-compact') &&
          cl?.contains('depth-compact') &&
          cl?.contains('vitals-compact')
      );
    },
    undefined,
    { timeout: 25_000 }
  );

  // Shrunk depth strip must show the live diver silhouette marker.
  const hasMiniMarker = await page.evaluate(() => {
    const svg = document.querySelector('#whale-marker-mini svg.diver-svg-marker');
    if (!svg) return false;
    const r = svg.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
  assert.equal(hasMiniMarker, true, 'Expected visible diver silhouette marker inside #whale-marker-mini');

  // Expanding vitals manually leaves other panels shrunk.
  await page.locator('#btn-expand-vitals').click();
  await page.waitForFunction(
    () => !document.getElementById('app')?.classList.contains('vitals-compact'),
    undefined,
    { timeout: 3_000 }
  );

  // Replay (R) preserves panel states.
  await page.keyboard.press('r');
  await page.waitForTimeout(400);
  const afterReplay = await page.evaluate(() => {
    const cl = document.getElementById('app')?.classList;
    return {
      globe: cl?.contains('globe-compact') ?? false,
      mission: cl?.contains('mission-compact') ?? false,
      depth: cl?.contains('depth-compact') ?? false,
      vitals: cl?.contains('vitals-compact') ?? false,
    };
  });
  assert.deepEqual(afterReplay, { globe: true, mission: true, depth: true, vitals: false });

  // Fixed inner widths prevent content reflow during the 280 ms expand/shrink transition.
  const vitalsInnerWidth = await page.locator('.vitals-panel-big').evaluate((el) => el.getBoundingClientRect().width);
  assert.equal(Math.round(vitalsInnerWidth), 190, `Expected fixed .vitals-panel-big width 190px, got ${vitalsInnerWidth}`);

  // Two clicks at the exact same 📍 coordinates expand the globe, then shrink it back (↺ is not under the cursor).
  const globeBox = await page.locator('#btn-expand-globe').boundingBox();
  assert.ok(globeBox, 'Expected #btn-expand-globe bounding box');
  const cx = globeBox.x + globeBox.width / 2;
  const cy = globeBox.y + globeBox.height / 2;
  await page.mouse.click(cx, cy);
  await page.waitForFunction(
    () => !document.getElementById('app')?.classList.contains('globe-compact'),
    undefined,
    { timeout: 3_000 }
  );
  await page.waitForTimeout(350);
  const globeInnerWidth = await page.locator('.globe-panel-big').evaluate((el) => el.getBoundingClientRect().width);
  assert.equal(Math.round(globeInnerWidth), 224, `Expected fixed .globe-panel-big width 224px, got ${globeInnerWidth}`);
  await page.mouse.click(cx, cy);
  await page.waitForFunction(
    () => Boolean(document.getElementById('app')?.classList.contains('globe-compact')),
    undefined,
    { timeout: 3_000 }
  );

  // Rare Episode regression: when mission stays expanded (P1), shrunk 📍 must keep the exact same top as when mission is shrunk.
  const episodes = ['octopus_long_watch', 'gannet_plunge_dive', 'sailfish_invisible_sword', 'iguana_cold_dive'] as const;
  for (const ep of episodes) {
    await page.evaluate(() => {
      window.localStorage.setItem('deepforagers.hudPanels', JSON.stringify({ mission: 'expanded' }));
    });
    await page.goto(`${baseUrl}/?episode=${ep}&test=true`, { waitUntil: 'domcontentloaded' });
    await page.locator('#app.is-rare-episode:not(.is-onboarding)').waitFor({ state: 'visible', timeout: 10_000 });
    await page.waitForFunction(
      () => Boolean(document.getElementById('app')?.classList.contains('globe-compact')),
      undefined,
      { timeout: 25_000 }
    );
    const globeTopExpandedMission = await page.locator('#expedition-globe-card').evaluate((el) => el.getBoundingClientRect().top);

    if (ep === 'octopus_long_watch') {
      const envCheck = await page.evaluate(() => {
        const d = document.getElementById('mission-env-depth');
        const t = document.getElementById('mission-env-temp');
        return {
          scrollW: d?.scrollWidth ?? 0,
          clientW: d?.clientWidth ?? 0,
          depthFont: d ? getComputedStyle(d).fontSize : '',
          tempFont: t ? getComputedStyle(t).fontSize : '',
        };
      });
      assert.ok(
        envCheck.scrollW <= envCheck.clientW,
        `Expected "Shallow den" to fit in #mission-env-depth without overflow, got ${JSON.stringify(envCheck)}`
      );
      assert.equal(envCheck.depthFont, envCheck.tempFont, 'Expected Depth and Temp env values to keep matching fontSize');
    }

    // Shrink mission and confirm 📍 keeps the exact same top (within 1 px).
    await page.locator('#btn-shrink-mission').evaluate((el) => (el as HTMLButtonElement).click());
    await page.waitForFunction(
      () => Boolean(document.getElementById('app')?.classList.contains('mission-compact')),
      undefined,
      { timeout: 3_000 }
    );
    const globeTopShrunkMission = await page.locator('#expedition-globe-card').evaluate((el) => el.getBoundingClientRect().top);
    assert.ok(
      Math.abs(globeTopExpandedMission - globeTopShrunkMission) <= 1,
      `Expected shrunk 📍 top unchanged on ${ep} (mission open=${globeTopExpandedMission}, shrunk=${globeTopShrunkMission})`
    );
  }
  await page.evaluate(() => {
    window.localStorage.removeItem('deepforagers.hudPanels');
  });
}
