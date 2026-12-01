import { expect, test } from '@playwright/test';

import { useMockBackend } from '../fixtures';

/** Reproduces "black screen" reports: every saved look value on Me and the editor. */
const THEMES = ['graphite', 'ember', 'forest', 'night', 'aurora', 'holo', 'great-hall', 'dragon-archive', 'moonlit-reading-room', 'house-wanderers', 'house-weavers-premium-a', 'house-seekers-premium-b'];
const FRAMES = ['none', 'aurora', 'moon', 'leaves', 'house-seekers', 'house-wanderers-animated'];
const PACKS = ['none', 'royal', 'house-luminaries', 'house-weavers-bundle'];
const NAMES = ['plain', 'holo', 'house-weavers'];

const cases = [...THEMES.map((v) => ({ theme: v })), ...FRAMES.map((v) => ({ frame: v })), ...PACKS.map((v) => ({ pack: v })), ...NAMES.map((v) => ({ name_style: v }))];

test.describe('@audit black screens', () => {
  for (const c of cases) {
    test(`look ${JSON.stringify(c)}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      await useMockBackend(page, { corner: c });
      for (const path of ['/me', '/corner/edit']) {
        await page.goto(path);
        await page.waitForTimeout(1500);
        const dark = await page.evaluate(() => {
          const t = document.body.innerText.trim();
          return t.length < 5;
        });
        expect.soft(dark, `${path} is blank`).toBe(false);
      }
      expect.soft(errors.filter((e) => !/favicon|Failed to load resource|WebSocket connection/.test(e))).toEqual([]);
    });
  }
});
