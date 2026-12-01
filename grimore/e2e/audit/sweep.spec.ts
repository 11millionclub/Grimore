/// <reference types="node" />
/**
 * Layout and theme audit. Visits every route (listed from src/app) at several
 * widths, in every genre theme, light and dark, against the mock backend, and
 * reports: elements wider than the viewport, text overflowing its box, words
 * broken mid-word, buttons cut off by the screen edge, text below 3:1 contrast,
 * console errors and error screens. A second pass taps every button on every
 * screen and records page errors.
 *
 *   npx playwright test e2e/audit --project=audit
 *   AUDIT_THEMES=fantasy:light AUDIT_WIDTHS=320,390 ... to narrow it down
 *
 * Results: e2e-audit/report.json (python3 scripts/audit-report.py summarises it)
 * and 390 px screenshots per theme for the contact sheets (scripts/contact-sheet.py).
 */
import { test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

import { useMockBackend } from '../fixtures';

const OUT = path.join(__dirname, '..', '..', 'e2e-audit');
// The fifteen themes of the catalogue (single-variant families appear once).
const CATALOGUE = ['minimalist:light', 'minimalist:dark', 'fantasy:light', 'fantasy:dark', 'cottagecore:light', 'cottagecore:dark', 'scifi:light', 'scifi:dark', 'academia:light', 'academia:dark', 'gothic:light', 'gothic:dark', 'steampunk:dark', 'coastal:light', 'dystopian:dark'];
const THEMES = (process.env.AUDIT_THEMES?.split(',') ?? CATALOGUE).map((t) => t.split(':') as [string, string]);
const WIDTHS = (process.env.AUDIT_WIDTHS ?? '320,360,390,430,768').split(',').map(Number);
/** Screens shown on the contact sheets. */
const SHEET = ['/', '/explore', '/grimore', '/houses', '/play', '/me', '/settings', '/app-theme', '/book/b1', '/house-cup', '/house', '/game/g1', '/wrapped', '/corner/edit', '/notifications', '/discover'];

/** Fixture ids for dynamic segments. */
const PARAMS: Record<string, string> = { id: 'b1', name: 'Toni Morrison', house: 'wanderers', code: 'ABCD2345', userId: '22222222-2222-4222-8222-222222222222', bookId: 'b1', username: 'ines.reads', communityId: 'cm1' };
const SPECIAL: Record<string, string> = { '/chat/[id]': '/chat/c1', '/community/[id]': '/community/cm1', '/community/join/[id]': '/community/join/cm1', '/community/manage/[id]': '/community/manage/cm1', '/community/members/[id]': '/community/members/cm1', '/game/[id]': '/game/g1', '/post/[id]': '/post/p1', '/shelf/[id]': '/shelf/reading', '/thread/[id]': '/thread/t1' };
/** Routes that only make sense signed out, mid-onboarding or with a camera. */
const SKIP = new Set(['/onboarding', '/sorting', '/reset-password', '/scan', '/forgot-password', '/sign-in', '/sign-up', '/(auth)']);

function routes(): string[] {
  const root = path.join(__dirname, '..', '..', 'src', 'app');
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (f.endsWith('.tsx') && !f.startsWith('_') && !f.startsWith('+')) {
        let r = '/' + path.relative(root, p).replace(/\.tsx$/, '').replace(/\\/g, '/');
        r = r.replace(/\/\([^)]+\)/g, '').replace(/\/index$/, '') || '/';
        if (r === '') r = '/';
        if (SPECIAL[r]) r = SPECIAL[r];
        r = r.replace(/\[([^\]]+)\]/g, (_, k: string) => encodeURIComponent(PARAMS[k] ?? 'x'));
        if (!SKIP.has(r)) out.push(r);
      }
    }
  };
  walk(root);
  return [...new Set(out)].sort();
}

type Issue = { route: string; width: number; theme: string; kind: string; detail: string };

async function setTheme(page: Page, genre: string, mode: string) {
  await page.addInitScript(
    ([g, m]) => {
      try {
        localStorage.setItem('grimore-app-theme', JSON.stringify({ state: { genre: g, mode: m }, version: 3 }));
      } catch {
        /* ignore */
      }
    },
    [genre, mode],
  );
}

/** Runs in the page: finds layout and contrast problems. */
function inspect() {
  const vw = window.innerWidth;
  const out: { kind: string; detail: string }[] = [];
  const label = (el: Element) => ((el as HTMLElement).innerText || el.getAttribute('aria-label') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 60);
  const visible = (el: Element) => {
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  /** An ancestor that legitimately scrolls or clips sideways (carousels, clipped artwork). */
  const clippedSideways = (el: Element) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (['hidden', 'auto', 'scroll', 'clip'].includes(s.overflowX)) {
        const r = p.getBoundingClientRect();
        if (r.left >= -1 && r.right <= vw + 1) return true;
      }
      if (Number(getComputedStyle(p).opacity) === 0) return true;
    }
    return false;
  };
  if (document.documentElement.scrollWidth > vw + 1) out.push({ kind: 'page-wider-than-viewport', detail: `${document.documentElement.scrollWidth}px > ${vw}px` });

  const all = Array.from(document.querySelectorAll('body *'));
  for (const el of all) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if ((r.right > vw + 1 || r.left < -1) && r.width < vw * 3 && !clippedSideways(el) && (el as HTMLElement).innerText?.trim()) {
      // Only report the outermost offender.
      const parentOff = el.parentElement && (() => {
        const pr = el.parentElement!.getBoundingClientRect();
        return pr.right > vw + 1 || pr.left < -1;
      })();
      if (!parentOff) out.push({ kind: el.getAttribute('role') === 'button' ? 'button-cut-off' : 'wider-than-viewport', detail: `${label(el)} [${Math.round(r.left)}..${Math.round(r.right)}]` });
    }
  }

  const shown = (el: Element) => {
    for (let p: Element | null = el; p; p = p.parentElement) if (Number(getComputedStyle(p).opacity) < 0.05) return false;
    return true;
  };
  const texts = all.filter((el) => el.getAttribute('dir') === 'auto' && visible(el) && shown(el) && (el as HTMLElement).innerText?.trim());
  const parse = (c: string) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = 1] = m[1].split(',').map((x) => Number(x.trim()));
    return { r, g, b, a };
  };
  const lum = ({ r, g, b }: { r: number; g: number; b: number }) => {
    const f = (v: number) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const bgOf = (el: Element): { r: number; g: number; b: number } | 'image' | null => {
    for (let p: Element | null = el; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.backgroundImage && s.backgroundImage !== 'none') return 'image';
      if (p.querySelector(':scope > img, :scope > svg, :scope > div > img')) {
        // Text over a picture or illustration: contrast cannot be judged from colours.
        const img = p.querySelector(':scope > img, :scope > svg, :scope > div > img') as Element;
        const ir = img.getBoundingClientRect();
        const er = el.getBoundingClientRect();
        if (ir.left <= er.left && ir.right >= er.right && ir.top <= er.top && ir.bottom >= er.bottom) return 'image';
      }
      const c = parse(s.backgroundColor);
      if (c && c.a >= 0.9) return c;
    }
    return null;
  };
  for (const el of texts) {
    const he = el as HTMLElement;
    const s = getComputedStyle(he);
    // Text overflowing its own box without an ellipsis (numberOfLines truncation is fine).
    if (he.scrollWidth > he.clientWidth + 2 && s.textOverflow !== 'ellipsis' && (s.overflowX === 'hidden' || s.overflow === 'hidden')) out.push({ kind: 'text-clipped', detail: label(he) });
    const box = he.getBoundingClientRect();
    const parent = he.parentElement?.getBoundingClientRect();
    if (parent && box.right > parent.right + 2 && !clippedSideways(he) && parent.width > 0 && box.width > parent.width + 2) out.push({ kind: 'text-overflows-container', detail: `${label(he)} (${Math.round(box.width)} > ${Math.round(parent.width)})` });
    // Words broken across lines (rotated text, like book spines, cannot be judged this way).
    let rotated = false;
    for (let p: Element | null = he; p && !rotated; p = p.parentElement) {
      const m = getComputedStyle(p).transform.match(/matrix\(([^)]+)\)/);
      rotated = !!m && Math.abs(Number(m[1].split(',')[1])) > 0.01;
    }
    for (const node of rotated ? [] : Array.from(he.childNodes)) {
      if (node.nodeType !== 3) continue;
      const text = node.textContent ?? '';
      const re = /\S{2,}/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(text))) {
        const range = document.createRange();
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        const tops = new Set(Array.from(range.getClientRects()).filter((x) => x.width > 0).map((x) => Math.round(x.top)));
        if (tops.size > 1 && !m[0].includes('-') && !m[0].includes('/')) out.push({ kind: 'word-broken', detail: `"${m[0]}" in ${label(he)}` });
      }
    }
    // Contrast (3:1 floor here: the palette check enforces 4.5:1 for body text pairs).
    const fg = parse(s.color);
    const bg = bgOf(he);
    let o = 1;
    for (let p: Element | null = he; p; p = p.parentElement) o *= Number(getComputedStyle(p).opacity);
    // Hidden or mid-animation text (measuring copies, fading headers) is not judged.
    if (fg && bg && bg !== 'image' && o >= 0.5) {
      const a = fg.a * o;
      const mix = { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a) };
      const [L1, L2] = [lum(mix), lum(bg)].sort((x, y) => y - x);
      const ratio = (L1 + 0.05) / (L2 + 0.05);
      if (ratio < 3 && he.innerText.trim().length > 1) out.push({ kind: 'low-contrast', detail: `${ratio.toFixed(2)} ${label(he)}` });
    }
  }
  if (/Something went wrong|Unmatched Route|This screen doesn't exist/.test(document.body.innerText)) out.push({ kind: 'error-screen', detail: document.body.innerText.slice(0, 80) });
  return out;
}

const issues: Issue[] = [];
test.afterAll(() => {
  fs.mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, `report-${test.info().project.name}-${process.pid}.json`);
  fs.writeFileSync(file, JSON.stringify(issues, null, 1));
});

test.describe('@audit layout sweep', () => {
  test.describe.configure({ mode: 'parallel' });
  for (const [genre, mode] of THEMES) {
    test(`${genre} ${mode}`, async ({ page }) => {
      test.setTimeout(30 * 60_000);
      const theme = `${genre}:${mode}`;
      await setTheme(page, genre, mode);
      await page.emulateMedia({ colorScheme: mode === 'dark' ? 'dark' : 'light' });
      await useMockBackend(page);
      let errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error' && !/WebSocket|favicon|Failed to load resource|covers\.openlibrary/.test(m.text())) errors.push(m.text());
      });
      // AUDIT_SHEETS_ONLY=1: just the contact-sheet screens (quick visual review).
      for (const route of process.env.AUDIT_SHEETS_ONLY ? SHEET : routes()) {
        for (const width of WIDTHS) {
          errors = [];
          await page.setViewportSize({ width, height: 844 });
          await page.goto(route);
          // Long pages stagger their cards in; wait for the entrance animations to finish.
          await page.waitForTimeout(2400);
          const found = await page.evaluate(inspect).catch((e) => [{ kind: 'inspect-failed', detail: String(e) }]);
          const seen = new Set<string>();
          for (const f of found) {
            const key = f.kind + f.detail;
            if (seen.has(key)) continue;
            seen.add(key);
            issues.push({ route, width, theme, ...f });
          }
          for (const e of errors) issues.push({ route, width, theme, kind: 'console-error', detail: e.slice(0, 200) });
          if (width === 390 && SHEET.includes(route)) {
            const dir = path.join(OUT, 'shots', `${genre}-${mode}`);
            fs.mkdirSync(dir, { recursive: true });
            await page.screenshot({ path: path.join(dir, `${SHEET.indexOf(route).toString().padStart(2, '0')}${route.replace(/\//g, '_') || '_home'}.png`) });
          }
        }
      }
    });
  }
});

test.describe('@audit tap every button', () => {
  test('signed-in, fantasy light, 390 px', async ({ page }) => {
    test.setTimeout(60 * 60_000);
    await setTheme(page, 'fantasy', 'light');
    await useMockBackend(page);
    await page.setViewportSize({ width: 390, height: 844 });
    let errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', (d) => void d.dismiss());
    for (const route of routes()) {
      await page.goto(route);
      await page.waitForTimeout(700);
      const n = Math.min(20, await page.getByRole('button').count());
      for (let i = 0; i < n; i++) {
        errors = [];
        await page.goto(route);
        await page.waitForTimeout(500);
        const b = page.getByRole('button').nth(i);
        const name = ((await b.getAttribute('aria-label').catch(() => null)) ?? (await b.innerText().catch(() => '')) ?? '').slice(0, 40);
        // Never sign out or delete things in the sweep.
        if (/sign out|log out|delete|remove|leave|block/i.test(name)) continue;
        await b.click({ timeout: 2000, trial: false }).catch(() => undefined);
        await page.waitForTimeout(400);
        for (const e of errors) issues.push({ route, width: 390, theme: 'fantasy:light', kind: 'tap-error', detail: `${name}: ${e.slice(0, 160)}` });
        const body = await page.evaluate(() => document.body.innerText).catch(() => '');
        if (/Something went wrong/.test(body)) issues.push({ route, width: 390, theme: 'fantasy:light', kind: 'tap-error-screen', detail: name });
      }
    }
  });
});
