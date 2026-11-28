import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { palettes, type Palette } from './colors';
import { GENRE_FONTS, type FontSet } from './font-sets';

/** A few colours are enough to describe a palette; the rest is derived. */
type Base = { bg: string; surface: string; surface2: string; surface3: string; ink: string; muted: string; faint: string; accent: string; onAccent: string; gold: string; good: string; danger: string; dark: boolean };

function hexToRgb(hex: string) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export const rgba = (hex: string, a: number) => `rgba(${hexToRgb(hex).join(',')},${a})`;

export function build(b: Base): Palette {
  return {
    bg: b.bg,
    surface: b.surface,
    surface2: b.surface2,
    surface3: b.surface3,
    line: rgba(b.ink, b.dark ? 0.12 : 0.1),
    lineStrong: rgba(b.ink, b.dark ? 0.26 : 0.22),
    ink: b.ink,
    muted: b.muted,
    faint: b.faint,
    accent: b.accent,
    accentSoft: rgba(b.accent, b.dark ? 0.14 : 0.1),
    onAccent: b.onAccent,
    gold: b.gold,
    goldSoft: rgba(b.gold, 0.18),
    good: b.good,
    goodSoft: rgba(b.good, 0.12),
    danger: b.danger,
    glass: rgba(b.surface, 0.95),
    glassEdge: rgba(b.ink, 0.08),
    scrim: b.dark ? 'rgba(0,0,0,0.6)' : rgba(b.ink, 0.45),
    shadow: b.dark ? 'rgba(0,0,0,0.55)' : rgba(b.ink, 0.14),
  };
}

export type GenreId = 'fantasy' | 'romance' | 'scifi' | 'horror' | 'literary' | 'mystery' | 'historical' | 'contemporary';
export type Scheme = 'light' | 'dark';
export type ThemeMode = Scheme | 'system';

/** Colours of the floating tab bar. */
export type BarColors = { bg: string; edge: string; active: string; idle: string; seal: string; sealEdge: string; sealIcon: string; dot: string };

export type Genre = {
  id: GenreId;
  name: string;
  blurb: string;
  fonts: FontSet;
  palettes: Record<Scheme, Palette>;
  /** Tab bar colours; derived from the palette unless the genre sets its own. */
  bars?: Partial<Record<Scheme, BarColors>>;
};

/** Fantasy light keeps the original walnut-and-gold bar. */
const WALNUT: BarColors = { bg: 'rgba(28,19,13,0.97)', edge: 'rgba(198,154,67,0.65)', active: '#E8D19B', idle: 'rgba(242,233,216,0.72)', seal: '#54202A', sealEdge: '#C69A43', sealIcon: '#E8D19B', dot: '#C69A43' };

function deriveBar(c: Palette, dark: boolean): BarColors {
  return {
    bg: rgba(c.surface, 0.97),
    edge: rgba(c.gold, 0.65),
    active: dark ? c.accent : c.accent,
    idle: c.muted,
    seal: c.accent,
    sealEdge: c.gold,
    sealIcon: c.onAccent,
    dot: c.gold,
  };
}

/** Themes by book genre, each with a light and a dark palette. Fantasy is the original Grimore look. */
export const GENRES: Genre[] = [
  {
    id: 'fantasy',
    name: 'Fantasy',
    blurb: 'Walnut, ivory and antique gold',
    fonts: GENRE_FONTS.fantasy.fonts,
    palettes: palettes,
    bars: { light: WALNUT },
  },
  {
    id: 'romance',
    name: 'Romance',
    blurb: 'Blush pages and deep wine',
    fonts: GENRE_FONTS.romance.fonts,
    palettes: {
      light: build({ bg: '#FBF1F0', surface: '#FFFAF9', surface2: '#F3E1E0', surface3: '#E6C9C9', ink: '#2A1216', muted: '#6B4750', faint: '#7A5760', accent: '#7A1F35', onAccent: '#FFF6F5', gold: '#9C6A28', good: '#3F6B4A', danger: '#A3302A', dark: false }),
      dark: build({ bg: '#1A0B10', surface: '#26121A', surface2: '#321A23', surface3: '#482633', ink: '#F8E8EA', muted: '#D7B3BA', faint: '#B8949C', accent: '#F2A7B5', onAccent: '#1A0B10', gold: '#D9A866', good: '#9CC7A6', danger: '#F29A8E', dark: true }),
    },
  },
  {
    id: 'scifi',
    name: 'Science fiction',
    blurb: 'Steel, cyan and deep navy',
    fonts: GENRE_FONTS.scifi.fonts,
    palettes: {
      light: build({ bg: '#EEF2F6', surface: '#FFFFFF', surface2: '#E1E7EE', surface3: '#CBD5E0', ink: '#0B1626', muted: '#45556A', faint: '#56667B', accent: '#0A6680', onAccent: '#FFFFFF', gold: '#8F6510', good: '#1F7A55', danger: '#B42318', dark: false }),
      dark: build({ bg: '#070D1A', surface: '#0E1729', surface2: '#152138', surface3: '#1F2E4C', ink: '#E6EEF8', muted: '#A3B4CB', faint: '#8597B0', accent: '#5CD6F0', onAccent: '#04101C', gold: '#F2C14E', good: '#6FD3A1', danger: '#FF8A80', dark: true }),
    },
  },
  {
    id: 'horror',
    name: 'Horror',
    blurb: 'Bone, blood red and charcoal',
    fonts: GENRE_FONTS.horror.fonts,
    palettes: {
      light: build({ bg: '#EFEAE0', surface: '#F8F5EE', surface2: '#E3DCCF', surface3: '#D0C6B5', ink: '#17120F', muted: '#554A41', faint: '#635850', accent: '#8B0E12', onAccent: '#F8F5EE', gold: '#86621F', good: '#3B5B3A', danger: '#A3241B', dark: false }),
      dark: build({ bg: '#0F0F10', surface: '#18181A', surface2: '#222224', surface3: '#303033', ink: '#EDE7DC', muted: '#B8B0A5', faint: '#979087', accent: '#EA5E62', onAccent: '#0F0F10', gold: '#C9A45C', good: '#8FB98C', danger: '#FF7A6E', dark: true }),
    },
  },
  {
    id: 'literary',
    name: 'Literary fiction',
    blurb: 'Plain paper and ink',
    fonts: GENRE_FONTS.literary.fonts,
    palettes: {
      light: build({ bg: '#FAF8F3', surface: '#FFFFFF', surface2: '#F0ECE3', surface3: '#E0D9CB', ink: '#1A1A1A', muted: '#524E47', faint: '#625D55', accent: '#1F3A5F', onAccent: '#FFFFFF', gold: '#8C6B26', good: '#2F6B45', danger: '#B3261E', dark: false }),
      dark: build({ bg: '#16171A', surface: '#1F2024', surface2: '#292A2F', surface3: '#36383E', ink: '#EEECE6', muted: '#B8B4AB', faint: '#999589', accent: '#A9C1E8', onAccent: '#111318', gold: '#D2B36B', good: '#8FC79F', danger: '#F2958C', dark: true }),
    },
  },
  {
    id: 'mystery',
    name: 'Mystery & crime',
    blurb: 'Noir greys and mustard',
    fonts: GENRE_FONTS.mystery.fonts,
    palettes: {
      light: build({ bg: '#ECECEA', surface: '#F8F8F6', surface2: '#DFDFDC', surface3: '#C9C9C5', ink: '#121212', muted: '#474745', faint: '#575755', accent: '#232323', onAccent: '#F5C542', gold: '#806009', good: '#2F6B45', danger: '#A3241B', dark: false }),
      dark: build({ bg: '#0E0E0E', surface: '#181818', surface2: '#222222', surface3: '#2E2E2E', ink: '#ECECEC', muted: '#B0B0B0', faint: '#949494', accent: '#E0B53F', onAccent: '#111111', gold: '#E0B53F', good: '#8FC79F', danger: '#F2958C', dark: true }),
    },
  },
  {
    id: 'historical',
    name: 'Historical',
    blurb: 'Parchment by day, dark academia by night',
    fonts: GENRE_FONTS.historical.fonts,
    palettes: {
      light: build({ bg: '#EDE0C4', surface: '#F7EEDB', surface2: '#E4D4B2', surface3: '#D4BF96', ink: '#2A1B0E', muted: '#5A462D', faint: '#5F4B32', accent: '#6B3A1A', onAccent: '#F7EEDB', gold: '#7E5A17', good: '#3E5A2E', danger: '#9E2F22', dark: false }),
      dark: build({ bg: '#15120E', surface: '#211C16', surface2: '#2C261D', surface3: '#3E3528', ink: '#EDE3D1', muted: '#C2B398', faint: '#A39479', accent: '#C9A45C', onAccent: '#15120E', gold: '#C9A45C', good: '#8FAF8A', danger: '#E08A7E', dark: true }),
    },
  },
  {
    id: 'contemporary',
    name: 'Contemporary & YA',
    blurb: 'Bright, clean and a little violet',
    fonts: GENRE_FONTS.contemporary.fonts,
    palettes: {
      light: build({ bg: '#F7F6FB', surface: '#FFFFFF', surface2: '#ECEAF5', surface3: '#DAD6EA', ink: '#17142A', muted: '#4D4864', faint: '#5D5876', accent: '#5B3FD0', onAccent: '#FFFFFF', gold: '#946010', good: '#1F7A55', danger: '#C0262D', dark: false }),
      dark: build({ bg: '#121022', surface: '#1B1830', surface2: '#24203E', surface3: '#322D52', ink: '#EEEBFA', muted: '#B8B2D4', faint: '#9993B8', accent: '#B5A6FF', onAccent: '#121022', gold: '#F2C45A', good: '#7FD1A6', danger: '#FF8F8A', dark: true }),
    },
  },
];

export const genre = (id: string | null | undefined): Genre => GENRES.find((g) => g.id === id) ?? GENRES[0];

export function barColors(g: Genre, scheme: Scheme): BarColors {
  return g.bars?.[scheme] ?? deriveBar(g.palettes[scheme], scheme === 'dark');
}

/** The old colour-only themes, mapped to the closest genre and mode so nobody loses their choice. */
export const LEGACY_THEMES: Record<string, { genre: GenreId; mode: Scheme }> = {
  ivory: { genre: 'fantasy', mode: 'light' },
  midnight: { genre: 'fantasy', mode: 'dark' },
  paper: { genre: 'literary', mode: 'light' },
  slate: { genre: 'mystery', mode: 'dark' },
  parchment: { genre: 'historical', mode: 'light' },
  forest: { genre: 'literary', mode: 'light' },
  rose: { genre: 'romance', mode: 'light' },
  velvet: { genre: 'romance', mode: 'dark' },
  academia: { genre: 'historical', mode: 'dark' },
  celestial: { genre: 'scifi', mode: 'dark' },
  emerald: { genre: 'fantasy', mode: 'dark' },
};

/**
 * Reads a saved theme value: the new "genre:mode" form, a bare genre, or an
 * old theme id. Unknown values fall back to Fantasy, light.
 */
export function parseThemeValue(v: string | null | undefined): { genre: GenreId; mode: ThemeMode } {
  if (!v) return { genre: 'fantasy', mode: 'light' };
  if (LEGACY_THEMES[v]) return LEGACY_THEMES[v];
  const [g, m] = v.split(':');
  const known = GENRES.some((x) => x.id === g);
  const mode: ThemeMode = m === 'dark' || m === 'light' || m === 'system' ? m : 'light';
  return known ? { genre: g as GenreId, mode } : { genre: 'fantasy', mode: 'light' };
}
export const themeValue = (g: GenreId, m: ThemeMode) => `${g}:${m}`;

/** The chosen genre and mode, kept on the device so the app opens in it straight away; the account keeps a copy. */
type ThemeState = {
  genre: GenreId;
  mode: ThemeMode;
  /** The account's saved value last applied here, so a stale account copy never overrides a newer local choice. */
  accountValue?: string;
  set: (genre: GenreId, mode: ThemeMode) => void;
  setAccountValue: (v: string) => void;
};
export const useAppTheme = create<ThemeState>()(
  persist((set) => ({ genre: 'fantasy', mode: 'light', set: (genre, mode) => set({ genre, mode }), setAccountValue: (accountValue) => set({ accountValue }) }), {
    name: 'grimore-app-theme',
    version: 2,
    storage: createJSONStorage(() => AsyncStorage),
    // Version 1 stored { id: 'ivory' | 'midnight' | ... }.
    migrate: (old, version) => {
      if (version < 2) {
        const p = parseThemeValue((old as { id?: string } | null)?.id);
        return { genre: p.genre, mode: p.mode } as ThemeState;
      }
      return old as ThemeState;
    },
  }),
);
