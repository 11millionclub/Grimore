import { expect, test, type Page } from '@playwright/test';

import { MEM_LAYOUT, useMockBackend } from './fixtures';

/** Open a game and get past the intro and the countdown. */
async function play(page: Page, id: string) {
  await page.goto(`/game/${id}`);
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByText('Go')).toBeHidden({ timeout: 10_000 });
}

const card = (page: Page, i: number) => page.getByTestId(`memory-card-${i}`);

test.describe('@mock daily games: Memory and Clues', () => {
  test.beforeEach(async ({ page }) => {
    await useMockBackend(page);
  });

  test('Play lists Memory instead of Hidden cover', async ({ page }) => {
    await page.goto('/play');
    await expect(page.getByText('Memory', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Hidden cover')).toHaveCount(0);
  });

  for (const width of [320, 390, 430]) {
    test(`the Memory board shows 16 cards that fit at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await play(page, 'g2');
      await expect(page.getByTestId(/^memory-card-\d+$/)).toHaveCount(16);
      for (const i of [0, 3, 12, 15]) {
        const box = (await card(page, i).boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
        expect(Math.abs(box.height / box.width - 1.5)).toBeLessThan(0.05);
      }
      await expect(card(page, 0)).toHaveAttribute('aria-label', 'Card 1, face down');
    });
  }

  test('two cards that do not match turn back', async ({ page }) => {
    await play(page, 'g2');
    // Cards 0 and 1 hold different books.
    expect(MEM_LAYOUT[0]).not.toBe(MEM_LAYOUT[1]);
    await card(page, 0).click();
    await expect(card(page, 0)).toHaveAttribute('aria-label', 'Card 1, Dune cover');
    await card(page, 1).click();
    await expect(card(page, 1)).toHaveAttribute('aria-label', 'Card 2, Rebecca cover');
    await expect(card(page, 0)).toHaveAttribute('aria-label', 'Card 1, face down', { timeout: 3_000 });
    await expect(card(page, 1)).toHaveAttribute('aria-label', 'Card 2, face down');
    await expect(page.getByTestId('memory-pairs')).toHaveText('0 of 8 pairs');
    await expect(page.getByText('1 moves')).toBeVisible();
  });

  test('a match stays up, and finding every pair shows the result', async ({ page }) => {
    await play(page, 'g2');
    for (let book = 0; book < 8; book++) {
      const [a, b] = MEM_LAYOUT.map((x, i) => (x === book ? i : -1)).filter((i) => i >= 0);
      await card(page, a).click();
      await card(page, b).click();
      if (book === 0) {
        await expect(card(page, a)).toHaveAttribute('aria-label', /matched/);
        await expect(page.getByTestId('memory-pairs')).toHaveText('1 of 8 pairs');
      }
    }
    await expect(page.getByText(/^(Solved|First place)$/)).toBeVisible();
    await expect(page.getByText('8 moves · 0 mismatches')).toBeVisible();
    await expect(page.getByTestId('memory-squares')).toHaveText(/🟩🟩🟩🟩\s*🟩🟩🟩🟩/);
    await expect(page.getByText('Today’s books')).toBeVisible();
  });

  test('Clues lists at least 50 books and finds one by its Portuguese title', async ({ page }) => {
    await play(page, 'g3');
    const rows = page.getByTestId(/^clue-row-/);
    await expect(rows.first()).toBeVisible({ timeout: 10_000 });
    expect(await rows.count()).toBeGreaterThanOrEqual(50);
    await page.getByTestId('clues-search').fill('nome da rosa');
    await expect(rows).toHaveCount(1);
    await expect(page.getByTestId('clue-row-c-rose')).toContainText('The Name of the Rose');
    // Accent- and case-insensitive, on authors too.
    await page.getByTestId('clues-search').fill('UMBERTO');
    await expect(rows).toHaveCount(1);
  });

  test('a wrong guess stays crossed out and cannot be picked again; the answer wins', async ({ page }) => {
    await play(page, 'g3');
    await page.getByTestId('clues-search').fill('Fixture Novel 7');
    await page.getByTestId('clue-row-c6').click();
    await page.getByRole('button', { name: /^Guess: Fixture Novel 7$/ }).click();
    await expect(page.getByTestId('clue-row-c6')).toHaveAttribute('aria-label', 'Fixture Novel 7, wrong guess');
    await expect(page.getByTestId('clue-row-c6')).toHaveAttribute('aria-disabled', 'true');
    await page.getByTestId('clues-search').fill('rosa');
    await page.getByTestId('clue-row-c-rose').click();
    await page.getByRole('button', { name: /^Guess:/ }).click();
    await expect(page.getByText(/^(Solved|First place)$/)).toBeVisible();
  });
});

test.describe('@mock daily games in Portuguese', () => {
  test.use({ locale: 'pt-PT' });
  test.beforeEach(async ({ page }) => {
    await useMockBackend(page);
  });

  test('Clues shows the local title with the original underneath', async ({ page }) => {
    await play(page, 'g3');
    const row = page.getByTestId('clue-row-c-rose');
    await expect(row).toContainText('O Nome da Rosa');
    await expect(row).toContainText('The Name of the Rose');
  });
});
