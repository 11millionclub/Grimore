/**
 * Fails when any theme colour pair is below WCAG AA: 4.5:1 for body text,
 * 3:1 for large text, icons and ornaments. Run alone with `npm run contrast`.
 */
import { GENRES, barColors, type Scheme } from '../app-themes';
import { contrast } from '../contrast';
import { HOUSE_IDS, houseInk, houseTokens } from '../houses';
import { storyFields } from '../story';

// Hoisted above the imports by babel-jest: the theme store persists to AsyncStorage.
jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

type Pair = { name: string; fg: string; bg: string; min: number; base?: string };

function pairs(): Pair[] {
  const out: Pair[] = [];
  for (const g of GENRES) {
    for (const scheme of ['light', 'dark'] as Scheme[]) {
      const c = g.palettes[scheme];
      const id = `${g.id}/${scheme}`;
      const surfaces = { bg: c.bg, surface: c.surface, surface2: c.surface2 };
      for (const [sn, s] of Object.entries(surfaces)) {
        out.push({ name: `${id} ink on ${sn}`, fg: c.ink, bg: s, min: 4.5 });
        out.push({ name: `${id} muted on ${sn}`, fg: c.muted, bg: s, min: 4.5 });
        out.push({ name: `${id} faint on ${sn}`, fg: c.faint, bg: s, min: 4.5 });
        out.push({ name: `${id} accent on ${sn}`, fg: c.accent, bg: s, min: 4.5 });
        out.push({ name: `${id} danger on ${sn}`, fg: c.danger, bg: s, min: 4.5 });
        out.push({ name: `${id} good on ${sn}`, fg: c.good, bg: s, min: 3 });
        out.push({ name: `${id} gold (icons, large) on ${sn}`, fg: c.gold, bg: s, min: 3 });
        for (const h of HOUSE_IDS) out.push({ name: `${id} ${h} ink on ${sn}`, fg: houseInk(h, c), bg: s, min: 4.5 });
      }
      out.push({ name: `${id} ink on surface3`, fg: c.ink, bg: c.surface3, min: 4.5 });
      out.push({ name: `${id} onAccent on accent`, fg: c.onAccent, bg: c.accent, min: 4.5 });
      out.push({ name: `${id} ink on accentSoft`, fg: c.ink, bg: c.accentSoft, base: c.bg, min: 4.5 });
      out.push({ name: `${id} accent on accentSoft`, fg: c.accent, bg: c.accentSoft, base: c.bg, min: 4.5 });
      const bar = barColors(g, scheme);
      out.push({ name: `${id} tab active`, fg: bar.active, bg: bar.bg, base: c.bg, min: 4.5 });
      out.push({ name: `${id} tab idle`, fg: bar.idle, bg: bar.bg, base: c.bg, min: 4.5 });
      out.push({ name: `${id} tab seal icon`, fg: bar.sealIcon, bg: bar.seal, min: 3 });
    }
    for (const [k, f] of Object.entries(storyFields(g))) {
      out.push({ name: `${g.id} codex ${k} text`, fg: f.fg, bg: f.bg, min: 4.5 });
      out.push({ name: `${g.id} codex ${k} highlight (large)`, fg: f.hi, bg: f.bg, min: 3 });
    }
  }
  for (const h of HOUSE_IDS) out.push({ name: `${h} onPrimary on primary`, fg: houseTokens[h].onPrimary, bg: houseTokens[h].primary, min: 4.5 });
  return out;
}

test('every theme colour pair passes WCAG AA', () => {
  const failures = pairs()
    .map((p) => ({ ...p, ratio: contrast(p.fg, p.bg, p.base) }))
    .filter((p) => p.ratio < p.min)
    .map((p) => `${p.name}: ${p.ratio.toFixed(2)} < ${p.min} (${p.fg} on ${p.bg})`);
  expect(failures).toEqual([]);
});
