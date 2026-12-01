/// <reference types="node" />
/**
 * Captures one visual board per theme (V2 spec, sections 15-19) into
 * e2e-audit/boards/<theme>-<scheme>.png:  npx playwright test e2e/audit/boards.spec.ts --project=audit
 */
import { test } from '@playwright/test';
import path from 'node:path';

import { useMockBackend } from '../fixtures';

const ALL = ['minimalist:light', 'minimalist:dark', 'fantasy:light', 'fantasy:dark', 'cottagecore:light', 'cottagecore:dark', 'scifi:light', 'scifi:dark', 'gothic:light', 'gothic:dark', 'steampunk:dark', 'coastal:light', 'dystopian:dark'];

test.describe('@audit theme boards', () => {
  test.describe.configure({ mode: 'parallel' });
  for (const t of ALL) {
    test(t, async ({ page }) => {
      const [g, m] = t.split(':');
      await page.addInitScript(([gg, mm]) => localStorage.setItem('grimore-app-theme', JSON.stringify({ state: { genre: gg, mode: mm }, version: 4 })), [g, m]);
      await useMockBackend(page);
      await page.setViewportSize({ width: 390, height: 3000 });
      await page.goto(`/theme-board?theme=${g}&scheme=${m}`);
      await page.waitForTimeout(2500);
      await page.screenshot({ path: path.join(__dirname, '..', '..', 'e2e-audit', 'boards', `${g}-${m}.png`), clip: { x: 0, y: 0, width: 390, height: 2420 } });
    });
  }
});
