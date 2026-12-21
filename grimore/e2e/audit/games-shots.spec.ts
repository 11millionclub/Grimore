/// <reference types="node" />
/**
 * Screenshots of the daily Memory and Clues games for review (PR and docs),
 * at 320 and 390 px, light and dark, against the mock backend.
 *
 *   npx playwright test e2e/audit/games-shots.spec.ts --project=audit
 *
 * Writes docs/games/<game>-<state>-<width>-<scheme>.jpg.
 */
import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';

import { MEM_LAYOUT, useMockBackend } from '../fixtures';

const OUT = path.join(__dirname, '..', '..', 'docs', 'games');

async function setup(page: Page, width: number, scheme: 'light' | 'dark') {
  await page.setViewportSize({ width, height: Math.round(width * 2.05) });
  await page.addInitScript((m) => localStorage.setItem('grimore-app-theme', JSON.stringify({ state: { genre: 'minimalist', mode: m }, version: 3 })), scheme);
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
  // eslint-disable-next-line react-hooks/rules-of-hooks -- a Playwright helper, not a React hook
  await useMockBackend(page);
}

async function start(page: Page, id: string) {
  await page.goto(`/game/${id}`);
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByText('Go')).toBeHidden({ timeout: 10_000 });
}

const shot = (page: Page, name: string) => page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 72 });
const cards = (book: number) => MEM_LAYOUT.map((x, i) => (x === book ? i : -1)).filter((i) => i >= 0);

for (const width of [320, 390])
  for (const scheme of ['light', 'dark'] as const)
    test.describe(`@audit games screenshots ${width} ${scheme}`, () => {
      test.use({ deviceScaleFactor: 2, locale: 'pt-PT' });

      test('memory', async ({ page }) => {
        await setup(page, width, scheme);
        await start(page, 'g2');
        // Two pairs found, one card open.
        for (const book of [0, 3]) for (const i of cards(book)) await page.getByTestId(`memory-card-${i}`).click();
        await page.getByTestId(`memory-card-${cards(5)[0]}`).click();
        await expect(page.getByTestId('memory-pairs')).toHaveText('2 of 8 pairs');
        await page.waitForLoadState('networkidle');
        await shot(page, `memory-play-${width}-${scheme}`);
        await page.getByTestId(`memory-card-${cards(5)[1]}`).click();
        for (const book of [1, 2, 4, 6, 7]) for (const i of cards(book)) await page.getByTestId(`memory-card-${i}`).click();
        await expect(page.getByText(/^(Solved|First place)$/)).toBeVisible();
        await page.waitForLoadState('networkidle');
        await shot(page, `memory-result-${width}-${scheme}`);
      });

      test('clues', async ({ page }) => {
        await setup(page, width, scheme);
        await start(page, 'g3');
        await page.getByTestId('clues-search').fill('Fixture Novel 7');
        await page.getByTestId('clue-row-c6').click();
        await page.getByRole('button', { name: /^Guess:/ }).click();
        await expect(page.getByTestId('clue-row-c6')).toHaveAttribute('aria-label', /wrong guess/);
        await page.getByTestId('clues-search').fill('ro');
        await page.waitForLoadState('networkidle');
        await shot(page, `clues-play-${width}-${scheme}`);
      });
    });
