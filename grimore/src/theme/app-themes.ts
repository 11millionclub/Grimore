import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { type Palette } from './colors';
import { GENRE_FONTS, type FontSet } from './font-sets';

import { contrast, ensureContrast, luminance, parseColor, toHex } from './contrast';

const hexToRgb = (hex: string) => parseColor(hex);
export const rgba = (hex: string, a: number) => `rgba(${hexToRgb(hex).join(',')},${a})`;
const mix = (a: string, b: string, t: number) => toHex(hexToRgb(a).map((v, i) => v + (hexToRgb(b)[i] - v) * t) as [number, number, number]);

/**
 * The semantic roles of the specification (section 3) as given there:
 * appBackground, surface, surfaceMuted, textPrimary, textSecondary, accent,
 * accentSoft, border and the theme's metallic/ornament colour.
 */
type Spec = { bg: string; surface: string; muted: string; ink: string; secondary: string; accent: string; accentSoft: string; border: string; metallic: string };

/**
 * Builds a full palette from the specified tokens. The specification's HEX
 * values are starter proposals to be validated for contrast, so a token is
 * only nudged (darker on light themes, lighter on dark ones) where text would
 * otherwise read below WCAG AA (4.5:1 for text, 3:1 for icons and ornament).
 */
export function fromSpec(t: Spec): Palette {
  const dark = luminance(t.bg) < 0.2;
  const surfaces = [t.bg, t.surface, t.muted];
  const text = (c: string) => ensureContrast(c, surfaces, 4.5);
  const accent = text(t.accent);
  const onAccent = ['#FFFFFF', '#101010', t.bg, t.ink].sort((x, y) => contrast(y, accent) - contrast(x, accent))[0];
  const muted = text(t.secondary);
  // Selected chips and highlights put accent (and ink) text on accentSoft:
  // move it toward the page colour until both read at 4.5:1.
  let accentSoft = t.accentSoft;
  for (let k = 0; k <= 1 && (contrast(accent, accentSoft) < 4.5 || contrast(t.ink, accentSoft) < 4.5); k += 0.05) accentSoft = mix(t.accentSoft, t.bg, k);
  const good = text(dark ? '#8FC79F' : '#2F6B45');
  const danger = text(dark ? '#F2958C' : '#B3261E');
  return {
    bg: t.bg,
    surface: t.surface,
    surface2: t.muted,
    surface3: mix(t.muted, dark ? '#FFFFFF' : '#000000', dark ? 0.08 : 0.06),
    line: t.border,
    lineStrong: mix(t.border, t.ink, 0.3),
    ink: text(t.ink),
    muted,
    faint: text(mix(t.secondary, t.bg, 0.15)),
    accent,
    accentSoft,
    onAccent,
    gold: ensureContrast(t.metallic, surfaces, 3),
    goldSoft: rgba(t.metallic, 0.2),
    good,
    goodSoft: rgba(good, 0.12),
    danger,
    glass: rgba(t.surface, 0.95),
    glassEdge: rgba(t.ink, 0.08),
    scrim: dark ? 'rgba(0,0,0,0.6)' : rgba(t.ink, 0.45),
    shadow: dark ? 'rgba(0,0,0,0.55)' : rgba(t.ink, 0.14),
  };
}

/** Theme families of the specification's catalogue (section 2). */
export type GenreId = 'minimalist' | 'fantasy' | 'cottagecore' | 'scifi' | 'academia' | 'gothic' | 'steampunk' | 'coastal' | 'dystopian';
export type Scheme = 'light' | 'dark';
export type ThemeMode = Scheme | 'system';

/** Colours of the floating tab bar. */
export type BarColors = { bg: string; edge: string; active: string; idle: string; seal: string; sealEdge: string; sealIcon: string; dot: string };

export type Genre = {
  id: GenreId;
  name: string;
  /** Names of the light and dark themes (e.g. "Light Academia"). */
  names: Partial<Record<Scheme, string>>;
  blurb: string;
  tier: 'free' | 'premium';
  /** Which variants exist: Steampunk, Coastal and Dystopian have one. */
  variants: Scheme[];
  fonts: FontSet;
  palettes: Record<Scheme, Palette>;
  /** The library environment suggested with this theme (its id in library-room). */
  library: string;
  /** Names of the two theme frames (accent, metallic). */
  frames: [string, string];
};

/** The bar keeps one silhouette and icon set everywhere; a theme only recolours it. */
function deriveBar(c: Palette): BarColors {
  return { bg: rgba(c.surface, 0.97), edge: rgba(c.gold, 0.7), active: c.accent, idle: c.muted, seal: c.accent, sealEdge: c.gold, sealIcon: c.onAccent, dot: c.gold };
}

const both = (light: Spec, dark: Spec) => ({ light: fromSpec(light), dark: fromSpec(dark) });
const one = (p: Spec) => {
  const x = fromSpec(p);
  return { light: x, dark: x };
};

/** The catalogue, with the specification's starter colour tokens (section 5). */
export const GENRES: Genre[] = [
  {
    id: 'minimalist', name: 'Minimalist', names: { light: 'Minimalist Light', dark: 'Minimalist Dark' }, blurb: 'Clean, airy and quiet', tier: 'free', variants: ['light', 'dark'], fonts: GENRE_FONTS.minimalist.fonts, library: 'minimalist', frames: ['Forest green', 'Graphite'],
    palettes: both(
      { bg: '#F4F0E7', surface: '#FBFAF6', muted: '#E8E4DA', ink: '#26352D', secondary: '#68736A', accent: '#315A45', accentSoft: '#C8D2C2', border: '#D9D5CA', metallic: '#8C6D2F' },
      { bg: '#171A18', surface: '#222724', muted: '#2D342F', ink: '#F0F0E9', secondary: '#AEB8AE', accent: '#78977D', accentSoft: '#35483B', border: '#414A43', metallic: '#B89A5E' },
    ),
  },
  {
    id: 'fantasy', name: 'Fantasy', names: { light: 'Fantasy Light', dark: 'Fantasy Dark' }, blurb: 'Enchanted, arcane, a little magical', tier: 'free', variants: ['light', 'dark'], fonts: GENRE_FONTS.fantasy.fonts, library: 'fantasy', frames: ['Amethyst', 'Silver'],
    palettes: both(
      { bg: '#F3EBDD', surface: '#FBF7EF', muted: '#E7DDCF', ink: '#30263B', secondary: '#766A78', accent: '#72518C', accentSoft: '#D8C8E4', border: '#D8C9B6', metallic: '#C5A66A' },
      { bg: '#17111F', surface: '#24192E', muted: '#30233B', ink: '#F1EAF4', secondary: '#BDB0C6', accent: '#9B72C0', accentSoft: '#49345E', border: '#51415F', metallic: '#AEB5C4' },
    ),
  },
  {
    id: 'cottagecore', name: 'Cottagecore', names: { light: 'Cottagecore Light', dark: 'Cottagecore Dark' }, blurb: 'Moss, timber and lantern light', tier: 'free', variants: ['light', 'dark'], fonts: GENRE_FONTS.cottagecore.fonts, library: 'cottagecore', frames: ['Moss green', 'Warm bronze'],
    palettes: both(
      { bg: '#E8E6D8', surface: '#F4F0E4', muted: '#D8DCCB', ink: '#2D3528', secondary: '#6E7564', accent: '#586B43', accentSoft: '#C4CDAF', border: '#C8C5B4', metallic: '#765238' },
      { bg: '#25271F', surface: '#303328', muted: '#3B4032', ink: '#F0E9D8', secondary: '#B9B29E', accent: '#91A16B', accentSoft: '#46523A', border: '#555644', metallic: '#8B6545' },
    ),
  },
  {
    id: 'scifi', name: 'Sci-Fi', names: { light: 'Sci-Fi Light', dark: 'Sci-Fi Dark' }, blurb: 'Clean surfaces, turquoise light', tier: 'premium', variants: ['light', 'dark'], fonts: GENRE_FONTS.scifi.fonts, library: 'scifi', frames: ['Turquoise', 'Electric cyan'],
    palettes: both(
      { bg: '#EEF5F4', surface: '#FAFDFC', muted: '#DDEBE9', ink: '#172D32', secondary: '#5E7478', accent: '#18A9B5', accentSoft: '#B9E8E7', border: '#C5D9D8', metallic: '#24444B' },
      { bg: '#10191E', surface: '#17262D', muted: '#20343B', ink: '#EAF7F6', secondary: '#9BB7B9', accent: '#20C5D0', accentSoft: '#174B53', border: '#31545A', metallic: '#20C5D0' },
    ),
  },
  {
    id: 'academia', name: 'Academia', names: { light: 'Light Academia', dark: 'Dark Academia' }, blurb: 'Parchment, ink and antique brass', tier: 'premium', variants: ['light', 'dark'], fonts: GENRE_FONTS.academia.fonts, library: 'fantasy', frames: ['Brown leather', 'Antique brass'],
    palettes: both(
      { bg: '#F1E8D6', surface: '#FBF6EA', muted: '#E5D8C2', ink: '#34291F', secondary: '#766B5B', accent: '#7C5737', accentSoft: '#D7C29A', border: '#D7C7AE', metallic: '#9A7440' },
      { bg: '#211D19', surface: '#2D2721', muted: '#393128', ink: '#F0E6D4', secondary: '#B7A990', accent: '#A7834F', accentSoft: '#55432D', border: '#514536', metallic: '#A7834F' },
    ),
  },
  {
    id: 'gothic', name: 'Romantic Gothic', names: { light: 'Romantic Gothic Light', dark: 'Romantic Gothic Dark' }, blurb: 'Stone pillars, roses and candlelight', tier: 'premium', variants: ['light', 'dark'], fonts: GENRE_FONTS.gothic.fonts, library: 'gothic', frames: ['Dark rose', 'Deep burgundy'],
    palettes: both(
      { bg: '#F0E6E0', surface: '#FAF5F1', muted: '#E4D6D0', ink: '#38252A', secondary: '#806D70', accent: '#98515E', accentSoft: '#D8B5B8', border: '#D6C3BC', metallic: '#B49A75' },
      { bg: '#1D1218', surface: '#2A1921', muted: '#39232D', ink: '#F2E8E7', secondary: '#C0AEB0', accent: '#76283E', accentSoft: '#4A2633', border: '#593542', metallic: '#B99A75' },
    ),
  },
  {
    id: 'steampunk', name: 'Steampunk', names: { dark: 'Steampunk' }, blurb: 'Brass, copper and old leather', tier: 'premium', variants: ['dark'], fonts: GENRE_FONTS.steampunk.fonts, library: 'steampunk', frames: ['Copper', 'Brass'],
    palettes: one({ bg: '#241C16', surface: '#33271D', muted: '#443426', ink: '#F1E3CF', secondary: '#BDA98E', accent: '#B7793E', accentSoft: '#70502F', border: '#71563A', metallic: '#C49A55' }),
  },
  {
    id: 'coastal', name: 'Coastal', names: { light: 'Coastal' }, blurb: 'Sea mist, teal and weathered timber', tier: 'premium', variants: ['light'], fonts: GENRE_FONTS.coastal.fonts, library: 'coastal', frames: ['Ocean teal', 'Navy'],
    palettes: one({ bg: '#E9F0ED', surface: '#F7F5EE', muted: '#D9E5E1', ink: '#18333A', secondary: '#61777A', accent: '#286C78', accentSoft: '#B5D2D1', border: '#C6D5D0', metallic: '#203D56' }),
  },
  {
    id: 'dystopian', name: 'Dystopian', names: { dark: 'Dystopian' }, blurb: 'Concrete, rust and returning green', tier: 'premium', variants: ['dark'], fonts: GENRE_FONTS.dystopian.fonts, library: 'dystopian', frames: ['Rust', 'Overgrown olive'],
    palettes: one({ bg: '#242522', surface: '#30312C', muted: '#3B3D36', ink: '#E9E4D6', secondary: '#B0AA98', accent: '#A66B42', accentSoft: '#59634A', border: '#55564B', metallic: '#C18B4E' }),
  },
];

export const genre = (id: string | null | undefined): Genre => GENRES.find((g) => g.id === id) ?? GENRES.find((g) => g.id === 'academia')!;
/** The scheme a family actually shows: single-variant themes ignore light/dark. */
export const schemeFor = (g: Genre, s: Scheme): Scheme => (g.variants.includes(s) ? s : g.variants[0]);
export const themeName = (g: Genre, s: Scheme) => g.names[schemeFor(g, s)] ?? g.name;

export function barColors(g: Genre, scheme: Scheme): BarColors {
  return deriveBar(g.palettes[schemeFor(g, scheme)]);
}

/** Earlier theme ids, mapped to the closest theme so nobody loses their choice. */
export const LEGACY_THEMES: Record<string, { genre: GenreId; mode: Scheme }> = {
  ivory: { genre: 'academia', mode: 'light' },
  midnight: { genre: 'academia', mode: 'dark' },
  paper: { genre: 'minimalist', mode: 'light' },
  slate: { genre: 'minimalist', mode: 'dark' },
  parchment: { genre: 'academia', mode: 'light' },
  forest: { genre: 'cottagecore', mode: 'light' },
  rose: { genre: 'gothic', mode: 'light' },
  velvet: { genre: 'gothic', mode: 'dark' },
  academia: { genre: 'academia', mode: 'dark' },
  celestial: { genre: 'scifi', mode: 'dark' },
  emerald: { genre: 'cottagecore', mode: 'dark' },
  // Genre themes from the previous pass (never released).
  romance: { genre: 'gothic', mode: 'light' },
  horror: { genre: 'dystopian', mode: 'dark' },
  literary: { genre: 'minimalist', mode: 'light' },
  mystery: { genre: 'minimalist', mode: 'dark' },
  historical: { genre: 'academia', mode: 'light' },
  contemporary: { genre: 'minimalist', mode: 'light' },
};

/**
 * Reads a saved theme value: "family:mode", a bare family, or an earlier id.
 * Unknown values fall back to Light Academia (the original Grimore look).
 */
export function parseThemeValue(v: string | null | undefined): { genre: GenreId; mode: ThemeMode } {
  const fallback = { genre: 'academia' as GenreId, mode: 'light' as ThemeMode };
  if (!v) return fallback;
  const [g, m] = v.split(':');
  const mode: ThemeMode = m === 'dark' || m === 'light' || m === 'system' ? m : 'light';
  if (GENRES.some((x) => x.id === g)) return { genre: g as GenreId, mode };
  if (LEGACY_THEMES[g]) return m ? { genre: LEGACY_THEMES[g].genre, mode } : LEGACY_THEMES[g];
  return fallback;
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
  persist((set) => ({ genre: 'academia', mode: 'light', set: (genre, mode) => set({ genre, mode }), setAccountValue: (accountValue) => set({ accountValue }) }), {
    name: 'grimore-app-theme',
    version: 3,
    storage: createJSONStorage(() => AsyncStorage),
    // Version 1 stored { id: 'ivory' | 'midnight' | ... }.
    migrate: (old, version) => {
      if (version < 2) {
        const p = parseThemeValue((old as { id?: string } | null)?.id);
        return { genre: p.genre, mode: p.mode } as ThemeState;
      }
      if (version < 3) {
        const o = old as ThemeState;
        const p = parseThemeValue(`${o.genre}:${o.mode}`);
        return { ...o, genre: p.genre, mode: p.mode } as ThemeState;
      }
      return old as ThemeState;
    },
  }),
);
