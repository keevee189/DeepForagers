import assert from 'node:assert/strict';
import type { BrowserContext, Page } from 'playwright';
import { EPISODE_CATALOG } from '../../ts/episodes.js';

interface ContractSession {
  context: BrowserContext;
  page: Page;
  assertClean: (contextLabel: string) => void;
}

/** Essential check: one story from the start of chapter 4 to its end card at double speed. */
export async function assertStoryEndEssentialContract(
  createSession: (viewport: { width: number; height: number }) => Promise<ContractSession>,
  baseUrl: string
): Promise<void> {
  const session = await createSession({ width: 1280, height: 800 });
  try {
    const { page } = session;
    await page.goto(`${baseUrl}/?episode=brinicle&chapter=4&speed=2&commentary=0`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.getElementById('welcome-overlay')?.classList.contains('hidden') ?? false);
    assert.equal(await page.locator('#complete-overlay[open]').count(), 0, 'The end card waits for the end');
    await page.locator('#complete-overlay[open]').waitFor({ state: 'visible', timeout: 45_000 });
    const title = await page.locator('#complete-title').textContent();
    assert.ok(title?.includes(EPISODE_CATALOG.brinicle.title), `The end card names the story, got "${title}"`);
    await page.locator('#btn-close-complete').click();
    assert.equal(await page.locator('#complete-overlay[open]').count(), 0, 'The end card closes');
    session.assertClean('a story from chapter 4 to its end');
  } finally {
    await session.context.close();
  }
}

/** Exhaustive check: one story, the shortest, from its first second to its end card at double speed. Nothing is skipped. */
export async function assertStoryEndContract(
  createSession: (viewport: { width: number; height: number }) => Promise<ContractSession>,
  baseUrl: string
): Promise<void> {
  const session = await createSession({ width: 1280, height: 800 });
  try {
    const { page } = session;
    await page.goto(`${baseUrl}/?episode=brinicle&speed=2&commentary=0`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.getElementById('welcome-overlay')?.classList.contains('hidden') ?? false);
    assert.equal(await page.locator('#complete-overlay[open]').count(), 0, 'The end card waits for the end');
    // The chapter circle moves by itself, one chapter after the other.
    const chapters = await page.evaluate(() => new Promise<string[]>((resolve) => {
      const seen: string[] = [];
      const timer = window.setInterval(() => {
        const now = document.getElementById('chapter-circle')?.textContent?.match(/(\d)\s*\/\s*4/)?.[1];
        if (now && seen.at(-1) !== now) seen.push(now);
        if (document.querySelector('#complete-overlay[open]')) { window.clearInterval(timer); resolve(seen); }
      }, 100);
      window.setTimeout(() => { window.clearInterval(timer); resolve([...seen, 'no end card']); }, 100_000);
    }));
    assert.deepEqual(chapters, ['1', '2', '3', '4'], 'The story plays its four chapters in order and ends with its card');
    const title = await page.locator('#complete-title').textContent();
    assert.ok(title?.includes(EPISODE_CATALOG.brinicle.title), `The end card names the story, got "${title}"`);
    await page.locator('#btn-close-complete').click();
    assert.equal(await page.locator('#complete-overlay[open]').count(), 0, 'The end card closes');
    session.assertClean('a story to its end');
  } finally {
    await session.context.close();
  }
}
