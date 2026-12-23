/// <reference types="node" />
/**
 * Screenshots of every library room with books on the shelves, zoomed out,
 * zoomed in, and close enough to read the spines, for review (PR and docs), against the mock backend.
 *
 *   npx playwright test e2e/audit/shelves-shots.spec.ts --project=audit
 *
 * Writes docs/shelves/<room>-<room|close|spines>.jpg.
 */
import { expect, test } from '@playwright/test';
import path from 'node:path';

import { useMockBackend } from '../fixtures';

const OUT = path.join(__dirname, '..', '..', 'docs', 'shelves');
const ROOMS = [
  ['minimalist', 'light'],
  ['fantasy', 'dark'],
  ['cottagecore', 'dark'],
  ['scifi', 'dark'],
  ['gothic', 'dark'],
  ['steampunk', 'dark'],
  ['coastal', 'light'],
  ['dystopian', 'dark'],
] as const;

test.describe('@audit shelves screenshots', () => {
  test.use({ deviceScaleFactor: 2 });
  for (const [room, mode] of ROOMS)
    test(room, async ({ page }) => {
      await page.addInitScript(([g, m]) => localStorage.setItem('grimore-app-theme', JSON.stringify({ state: { genre: g, mode: m }, version: 3 })), [room, mode]);
      await useMockBackend(page, { covers: true });
      await page.goto('/grimore');
      const zoom = page.getByTestId('library-zoom');
      await expect(zoom).toBeVisible();
      await page.waitForTimeout(2500);
      await page.screenshot({ path: path.join(OUT, `${room}-room.jpg`), type: 'jpeg', quality: 70 });
      await zoom.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(OUT, `${room}-close.jpg`), type: 'jpeg', quality: 70 });
      await zoom.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(OUT, `${room}-spines.jpg`), type: 'jpeg', quality: 70 });
    });
});
