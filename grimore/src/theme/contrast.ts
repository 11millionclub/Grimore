/** WCAG 2 contrast helpers, shared by the theme (House inks) and the palette check. */

/** Parses #rgb, #rrggbb or rgba(r,g,b,a); a translucent colour is composited over `over`. */
export function parseColor(c: string, over?: string): [number, number, number] {
  const s = c.trim();
  if (s.startsWith('#')) {
    const h = s.slice(1);
    const full = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
  }
  const m = s.match(/rgba?\(([^)]+)\)/);
  if (!m) throw new Error(`Unreadable colour ${c}`);
  const [r, g, b, a = '1'] = m[1].split(',').map((x) => x.trim());
  const rgb = [Number(r), Number(g), Number(b)] as [number, number, number];
  const alpha = Number(a);
  if (alpha >= 1 || !over) return rgb;
  const base = parseColor(over);
  return rgb.map((v, i) => Math.round(v * alpha + base[i] * (1 - alpha))) as [number, number, number];
}

function channel(v: number) {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function luminance(c: string, over?: string) {
  const [r, g, b] = parseColor(c, over);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Contrast ratio of a foreground on a background (translucent colours composited over `base`). */
export function contrast(fg: string, bg: string, base?: string) {
  const back = base ? parseColor(bg, base) : parseColor(bg);
  const backHex = toHex(back);
  const a = luminance(fg, backHex);
  const b = luminance(backHex);
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

export function toHex([r, g, b]: [number, number, number]) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
}

/**
 * Darkens (on light backgrounds) or lightens (on dark ones) a colour, keeping
 * its hue, until it reaches `ratio` against every background given.
 */
export function ensureContrast(fg: string, bgs: string[], ratio: number) {
  const dark = luminance(bgs[0]) < 0.2;
  const start = parseColor(fg);
  for (let k = 0; k <= 1.0001; k += 0.02) {
    const target = dark ? 255 : 0;
    const c = toHex(start.map((v) => v + (target - v) * k) as [number, number, number]);
    if (bgs.every((b) => contrast(c, b) >= ratio)) return c;
  }
  return dark ? '#FFFFFF' : '#000000';
}
