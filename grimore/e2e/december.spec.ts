import { expect, test } from '@playwright/test';

import { useMockBackend, writes } from './fixtures';

const day = (offset: number) => new Date(Date.now() + offset * 86400e3).toISOString().slice(0, 10);

test.describe('@mock December fixes', () => {
  test.beforeEach(async ({ page }) => {
    await useMockBackend(page);
  });

  test('the newsletter says Coming soon and has no switch', async ({ page }) => {
    await page.goto('/settings');
    const row = page.getByText('Grimore newsletter');
    await row.scrollIntoViewIfNeeded();
    await expect(page.getByText('Coming soon').first()).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Grimore newsletter' })).toHaveCount(0);
  });

  test('the Blocks tab is now Profile sections and explains itself', async ({ page }) => {
    await page.goto('/corner/edit');
    await page.getByText('Profile sections', { exact: true }).click();
    await expect(page.getByText(/Choose what visitors see on the My Grimore tab/)).toBeVisible();
  });

  test('a review takes half stars, the spoiler switch and generic tags', async ({ page }) => {
    await page.goto('/review/b3');
    await expect(page.getByTestId('spoiler-row')).toBeVisible();
    await page.getByLabel('4 stars', { exact: true }).click(); // one tap: half of the 4th star
    await page.getByRole('switch', { name: 'Contains spoilers' }).click();
    await page.getByText('Cozy read', { exact: true }).click();
    await expect(page.getByText('How it felt', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Publish/ }).click();
    await expect.poll(() => writes.find((w) => w.path === 'reviews' && w.method === 'POST')?.body).toMatchObject({ rating: 3.5, has_spoilers: true, tags: ['cozy'] });
  });

  test('tapping the same star again gives the whole star', async ({ page }) => {
    await page.goto('/review/b3');
    await page.getByLabel('5 stars', { exact: true }).click();
    await page.getByLabel('5 stars', { exact: true }).click();
    await expect(page.getByLabel('Rating, 5 of 6')).toBeVisible();
  });

  test('the streak card opens the reading log, where a forgotten day can be added', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('streak-card').first().click();
    await expect(page).toHaveURL(/reading-log/);
    const target = page.getByTestId(`log-day-${day(-2)}`);
    await target.getByText('+ Add reading').click();
    await target.getByRole('button', { name: 'Save' }).click();
    await expect.poll(() => writes.find((w) => w.path === 'reading_sessions' && w.method === 'POST')?.body).toMatchObject({ start_page: 0, end_page: 20, created_at: `${day(-2)}T12:00:00Z` });
    // pages_read is a generated column: the database refuses any write to it.
    expect(writes.find((w) => w.path === 'reading_sessions' && w.method === 'POST')?.body).not.toHaveProperty('pages_read');
    // Today cannot be back-filled; older than a week neither.
    await expect(page.getByTestId(`log-day-${day(0)}`).getByText('+ Add reading')).toHaveCount(0);
    await expect(page.getByTestId(`log-day-${day(-10)}`).getByText('+ Add reading')).toHaveCount(0);
  });

  test('the book calendar shows when each book was started and finished', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');
    await page.getByRole('tab', { name: 'Calendar' }).click();
    const cal = page.getByTestId('book-calendar');
    await expect(cal).toBeVisible();
    // The fixture's books were read in November 2026.
    for (let i = 0; i < 36 && !/November 2026/.test((await page.getByTestId('calendar-title').textContent()) ?? ''); i++) await page.getByLabel('Previous month').click();
    await expect(page.getByTestId('calendar-title')).toHaveText(/November 2026/);
    await expect(page.getByTestId('cal-2026-11-08')).toHaveAttribute('aria-label', /finished/);
    await expect(cal.getByText(/7 days/).first()).toBeVisible();
    const box = await cal.boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(320);
    // A day opens "Select a book"; a book opens its page, with the reading timeline.
    await page.getByTestId('cal-2026-11-05').click();
    const sheet = page.getByTestId('calendar-day-sheet');
    await expect(sheet.getByText('Select a book')).toBeVisible();
    await sheet.getByText('Blindness').first().click();
    await expect(page).toHaveURL(/\/book\//);
    await expect(page.getByTestId('reading-timeline').getByText('Started')).toBeVisible();
  });

  test('all six hub tabs stay in sight at 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');
    for (const name of ['Activity', 'My Grimore', 'Calendar', 'Reviews', 'Stats', 'Shelves']) {
      const tab = page.getByRole('tab', { name }).first();
      await tab.scrollIntoViewIfNeeded();
      await expect(tab).toBeInViewport();
      const b = await tab.boundingBox();
      expect(b!.x).toBeGreaterThanOrEqual(0);
      expect(b!.x + b!.width).toBeLessThanOrEqual(320);
    }
    await page.getByRole('tab', { name: 'Stats' }).first().click();
  });

  test('a game waits for every cover before the countdown', async ({ page }) => {
    let release: () => void = () => {};
    const gate = new Promise<void>((r) => (release = r));
    await page.route(/covers\.test\//, async (route) => {
      await gate;
      return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="15"/>' });
    });
    await page.goto('/game/g2');
    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.getByTestId('game-loading')).toBeVisible();
    await expect(page.getByText('Go')).toHaveCount(0);
    release();
    await expect(page.getByTestId('game-loading')).toBeHidden({ timeout: 15_000 });
  });

  test('Readers Codex is now called Bookfolio', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Bookfolio').first()).toBeVisible();
    await expect(page.getByText('Readers Codex')).toHaveCount(0);
  });
});

test.describe('@mock shelf spines', () => {
  test('books stand as drawn spines in their cover colours, and the closest zoom reads their titles', async ({ page }) => {
    await useMockBackend(page, { covers: true });
    await page.goto('/grimore');
    const zoom = page.getByTestId('library-zoom');
    await zoom.click();
    await zoom.click();
    await expect(page.getByTestId('library-spines')).toBeVisible();
    // The title is printed along the spine (the cover image is not used for spines).
    await expect(page.getByTestId('library-spines').getByText('The Raven Heir', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^The Raven Heir/ }).locator('img')).toHaveCount(0);
  });
});
