import { expect, test } from '@playwright/test';

import { useMockBackend } from './fixtures';

/** UI flows against fixture data: fast, offline, safe to run anywhere. */
test.describe('@mock signed-in app', () => {
  test.beforeEach(async ({ page }) => {
    await useMockBackend(page);
  });

  test('home shows reading, goal, streak and the feed', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Grimore').first()).toBeVisible();
    await expect(page.getByText('One Hundred Years of Solitude').first()).toBeVisible();
    await expect(page.getByText('6 days')).toBeVisible();
    await expect(page.getByText('From people you follow')).toBeVisible();
    await expect(page.getByText('A parable that refuses to look away')).toBeVisible();
  });

  test('five-item bar: Explore, Add, Grimoire (centre, no label), Houses, Play', async ({ page }) => {
    await page.goto('/');
    const order = ['Explore', 'Add', 'Grimoire', 'Houses', 'Play'];
    const xs: number[] = [];
    for (const name of order) {
      const tab = page.getByRole('tab', { name, exact: true });
      await expect(tab).toBeVisible();
      xs.push((await tab.boundingBox())!.x);
    }
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    // The centre Grimoire button carries no visible label.
    expect((await page.getByRole('tab', { name: 'Grimoire', exact: true }).innerText()).trim()).toBe('');
    await expect(page.getByRole('tab', { name: 'Grimoire', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Home', exact: true })).toHaveCount(0);
    await expect(page.getByRole('tab', { name: 'Me', exact: true })).toHaveCount(0);
    await page.getByRole('tab', { name: 'Explore', exact: true }).click();
    await expect(page.getByText('Communities for you')).toBeVisible();
    await page.getByRole('tab', { name: 'Play', exact: true }).click();
    await expect(page.getByText('Memory', { exact: true }).first()).toBeVisible();
    await page.getByRole('tab', { name: 'Grimoire', exact: true }).click();
    await expect(page.getByText('Test Reader').first()).toBeVisible();
    await expect(page.getByText('One Hundred Years of Solitude').first()).toBeVisible();
  });

  test('Add opens the add sheet', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('tab', { name: 'Add', exact: true }).click();
    await expect(page.getByText('Photograph your shelf')).toBeVisible();
    await expect(page.getByText('Scan a barcode')).toBeVisible();
  });

  test('explore switches to communities and has no market', async ({ page }) => {
    await page.goto('/explore');
    await page.getByRole('tab', { name: 'Communities', exact: true }).click();
    await expect(page.getByText('Night Readers')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Market', exact: true })).toHaveCount(0);
  });

  test('a daily game shows its rules before the clock starts', async ({ page }) => {
    await page.goto('/game/g1');
    await expect(page.getByText('Hangman').first()).toBeVisible();
    await expect(page.getByText('The clock starts when the countdown ends.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
  });

  test('book page shows actions and details', async ({ page }) => {
    await page.goto('/book/b3');
    await expect(page.getByText('Blindness').first()).toBeVisible();
    await expect(page.getByText('Your rating')).toBeVisible();
    await expect(page.getByText('Write a review')).toBeVisible();
  });

  test('Customise toggles off a selected item and offers no banners', async ({ page }) => {
    await page.goto('/corner/edit?tab=frames');
    await expect(page.getByText('My Grimore').first()).toBeVisible();
    // The saved Gold frame is shown as selected; tapping it again goes back to the default.
    const gold = page.getByRole('button', { name: /^Gold/ });
    await expect(gold).toHaveAttribute('aria-selected', 'true');
    await gold.click();
    await expect(gold).not.toHaveAttribute('aria-selected', 'true');
    // Black, White and Gold in every theme, plus two in the theme's own colours.
    for (const name of ['Black', 'White', 'Gold']) await expect(page.getByRole('button', { name: new RegExp(`^${name}`) })).toBeVisible();
    // Banner themes, stickers and the House tab are gone.
    await expect(page.getByText('Banner stickers')).toHaveCount(0);
    await expect(page.getByText('Name and stickers')).toHaveCount(0);
  });

  test('import offers Kindle and Kobo alongside the CSV exports', async ({ page }) => {
    await page.goto('/import');
    await expect(page.getByText('Kindle highlights')).toBeVisible();
    await expect(page.getByText('Kobo library')).toBeVisible();
    await expect(page.getByText('Import from Goodreads')).toBeVisible();
  });

  test('screenshots of the main screens', async ({ page }, info) => {
    for (const path of ['/', '/explore', '/play', '/me', '/book/b3', '/community/cm1']) {
      await page.goto(path);
      await page.waitForTimeout(1500);
      await info.attach(path === '/' ? 'home' : path.slice(1).replace(/\//g, '-'), { body: await page.screenshot(), contentType: 'image/png' });
    }
  });
});

test.describe('@mock signed out', () => {
  test('welcome and sign-in screens', async ({ page }) => {
    await page.route(/\.supabase\.co\//, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    await page.goto('/');
    await expect(page.getByText('Everything you read,')).toBeVisible();
    await page.getByRole('button', { name: 'I already have an account' }).click();
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send sign-in link' })).toBeDisabled();
  });
});

test.describe('@mock sign-in details', () => {
  test('the password field has an eye to show what was typed', async ({ page }) => {
    await page.route(/\.supabase\.co\//, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    await page.goto('/sign-in');
    await page.getByText('Password', { exact: true }).first().click();
    const pw = page.getByLabel('Password', { exact: true }).last();
    await pw.fill('secret123');
    await expect(pw).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(pw).not.toHaveAttribute('type', 'password');
  });
});
