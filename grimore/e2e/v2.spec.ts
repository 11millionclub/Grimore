import { expect, test } from '@playwright/test';

import { useMockBackend } from './fixtures';

/** The V2 acceptance checklist (sections 12 and 18 of the revised specification). */
test.describe('@mock V2 design specification', () => {
  test.beforeEach(async ({ page }) => {
    await useMockBackend(page);
  });

  test('the bottom bar stays visible on every screen, including Add and a pushed page', async ({ page }) => {
    for (const path of ['/', '/add', '/book/b1', '/settings', '/corner/edit']) {
      await page.goto(path);
      await expect(page.getByTestId('tab-bar')).toBeVisible();
      await expect(page.getByRole('tab', { name: 'Grimoire', exact: true })).toBeVisible();
    }
  });

  test('themes live in Customize: no checkbox, no Academia, equal rows', async ({ page }) => {
    await page.goto('/app-theme');
    await expect(page).toHaveURL(/corner\/edit/);
    await expect(page.getByTestId('theme-picker')).toBeVisible();
    await expect(page.getByRole('checkbox')).toHaveCount(0);
    await expect(page.getByRole('switch')).toHaveCount(0);
    await expect(page.getByText(/Academia/)).toHaveCount(0);
    const ids = ['minimalist', 'fantasy', 'coastal', 'steampunk', 'dystopian'];
    const sizes = [];
    for (const id of ids) sizes.push(await page.getByTestId(`theme-${id}`).boundingBox());
    const w = sizes.map((b) => Math.round(b!.width));
    const h = sizes.map((b) => Math.round(b!.height));
    expect(new Set(w).size).toBe(1);
    expect(new Set(h).size).toBe(1);
    // The preview says what changes, and themes with one version hide the Light / Dark switch.
    await expect(page.getByTestId('theme-current').getByText('Library room')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Dark', exact: true })).toBeVisible();
    await page.getByTestId('theme-dystopian').click();
    await expect(page.getByTestId('theme-single-mode')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Dark', exact: true })).toHaveCount(0);
  });

  test('every screen gets the theme header, and the library opens zoomed out', async ({ page }) => {
    await page.goto('/explore');
    await expect(page.getByTestId('theme-header').first()).toBeVisible();
    await page.goto('/grimore');
    await expect(page.getByTestId('library-zoom').first()).toHaveAttribute('aria-label', 'Zoom in on the shelves');
  });

  test('How points work opens from an (i) button, not as a section', async ({ page }) => {
    await page.goto('/house-cup');
    await expect(page.getByText('How points work')).toHaveCount(0);
    await page.getByTestId('points-info').click();
    await expect(page.getByText('How points work')).toBeVisible();
  });

  test('a theme board shows header, banner, motifs, frames, palette and type', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 3200 });
    await page.goto('/theme-board?theme=steampunk&scheme=dark');
    await expect(page.getByTestId('theme-header').first()).toBeVisible();
    await expect(page.getByTestId('theme-banner')).toBeVisible();
    await expect(page.getByTestId('motif-gear')).toBeVisible();
    for (const f of ['Black', 'White', 'Gold']) await expect(page.getByText(f, { exact: true })).toBeVisible();
    await expect(page.getByText('appBackground')).toBeVisible();
    await expect(page.getByTestId('type-specimen')).toBeVisible();
  });
});
