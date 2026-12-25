import { expect, test } from '@playwright/test';

import { useMockBackend, writes } from './fixtures';

test.describe('@mock bug hunt', () => {
  test.beforeEach(async ({ page }) => {
    await useMockBackend(page);
  });

  test('the reader menu opens on the web, and Block works', async ({ page }) => {
    page.on('dialog', (d) => void d.accept());
    await page.goto('/user/ines.reads');
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Report', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Block', exact: true }).click();
    await expect.poll(() => writes.some((w) => w.path === 'user_blocks' && w.method === 'POST')).toBe(true);
  });

  test('the follow button says what it did', async ({ page }) => {
    await page.goto('/user/ines.reads');
    const button = page.getByRole('button', { name: /^(Follow|Following)$/ });
    await expect(button).toBeVisible();
    await page.waitForLoadState('networkidle');
    const follows = (await button.innerText()) === 'Follow';
    await button.click();
    await expect(page.getByText(follows ? /^Following \w+/ : 'Unfollowed').last()).toBeVisible();
    await expect.poll(() => writes.some((w) => w.path === 'follows' && w.method === (follows ? 'POST' : 'DELETE'))).toBe(true);
  });
});
