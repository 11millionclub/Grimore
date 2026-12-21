import { expect, test, type Locator, type Page } from '@playwright/test';

import { useMockBackend } from './fixtures';

/** True when no word in the element's text is split across two lines. */
async function wordsWhole(el: Locator) {
  return el.evaluate((root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent ?? '';
      const re = /\S+/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(text))) {
        const r = document.createRange();
        r.setStart(n, m.index);
        r.setEnd(n, m.index + m[0].length);
        const tops = new Set(Array.from(r.getClientRects()).filter((x) => x.width > 0).map((x) => Math.round(x.top)));
        if (tops.size > 1) return false;
      }
    }
    return true;
  });
}

async function insideViewport(page: Page, el: Locator) {
  const box = await el.boundingBox();
  const vw = page.viewportSize()!.width;
  return !!box && box.x >= -1 && box.x + box.width <= vw + 1;
}

test.describe('@mock responsive layout', () => {
  test.beforeEach(async ({ page }) => {
    await useMockBackend(page);
  });

  test('House names fit their tiles at 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 760 });
    await page.goto('/play');
    const names = page.getByTestId('cup-tiles').locator('[data-testid^="house-name-"]');
    await expect(names).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      const n = names.nth(i);
      await expect(n).toBeVisible();
      expect(await insideViewport(page, n)).toBe(true);
      const text = n.locator('[dir="auto"]').last();
      const fits = await text.evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().height < parseFloat(getComputedStyle(e).fontSize) * 2);
      expect(fits).toBe(true);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  for (const width of [320, 390]) {
    test(`Bookfolio title never breaks a word (${width} px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 760 });
      await page.goto('/wrapped');
      const title = page.getByTestId('codex-title');
      await expect(title).toBeVisible();
      await expect.poll(() => wordsWhole(title)).toBe(true);
      expect(await insideViewport(page, title)).toBe(true);
    });
  }

  test('every Bookfolio slide has a Share button', async ({ page }) => {
    await page.goto('/wrapped?period=year');
    const share = page.getByTestId('codex-share');
    const vw = page.viewportSize()!.width;
    let seen = 0;
    let last = '';
    for (let i = 0; i < 14; i++) {
      await expect(share).toBeVisible();
      await expect(page.getByTestId('codex-download')).toBeVisible();
      seen++;
      const now = await page.evaluate(() => document.body.innerText);
      if (now === last) break;
      last = now;
      await page.mouse.click(vw * 0.8, 400);
      await page.waitForTimeout(450);
    }
    // The mock year has an opening slide, the house slide and the summary at least.
    expect(seen).toBeGreaterThanOrEqual(2);
  });

  test('switching theme changes fonts and colours', async ({ page }) => {
    // Themes live inside Customize, reached from the Grimoire hub.
    await page.goto('/corner/edit?tab=theme');
    const heading = page.getByText('Free', { exact: true }).first();
    const before = { font: await heading.evaluate((e) => getComputedStyle(e).fontFamily) };
    const bodyBg = () => heading.evaluate((e) => getComputedStyle(e).color);
    const bgBefore = await bodyBg();
    await page.getByTestId('theme-scifi').click();
    await page.getByRole('tab', { name: 'Light', exact: true }).click();
    await expect.poll(() => heading.evaluate((e) => getComputedStyle(e).fontFamily)).not.toBe(before.font);
    await expect.poll(() => heading.evaluate((e) => getComputedStyle(e).fontFamily)).toContain('Inter');
    await page.getByRole('tab', { name: 'Dark', exact: true }).click();
    await expect.poll(bodyBg).not.toBe(bgBefore);
  });

  test('Hangman fits at 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/game/g1');
    await page.getByRole('button', { name: 'Start' }).click();
    const words = page.getByTestId('hangman-word');
    await expect(words.first()).toBeVisible({ timeout: 10_000 });
    for (let i = 0; i < (await words.count()); i++) expect(await insideViewport(page, words.nth(i))).toBe(true);
    for (const l of ['Q', 'P', 'A', 'L', 'Z', 'M']) expect(await insideViewport(page, page.getByRole('button', { name: `Letter ${l}` }))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  test('Home reading card is the full content width', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const card = page.getByTestId('reading-card').first();
    await expect(card).toBeVisible();
    const row = await page.getByTestId('reading-row').boundingBox();
    const box = await card.boundingBox();
    // Full width minus the page gutters (and a small peek when there are several books).
    expect(box!.width).toBeGreaterThanOrEqual(row!.width - 40 - 28 - 1);
    const update = card.getByRole('button', { name: /Update/ });
    const ub = await update.boundingBox();
    expect(ub!.width).toBeGreaterThan(box!.width - 40);
  });
});
