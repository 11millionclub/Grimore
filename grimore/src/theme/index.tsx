import * as Font from 'expo-font';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { barColors, genre, schemeFor, useAppTheme, type BarColors, type Genre, type GenreId, type Scheme, type ThemeMode } from './app-themes';
import { type Palette } from './colors';
import { GENRE_FONTS, type FontSet } from './font-sets';
import { buildType, layout, motion, radius, spacing, type TypeScale } from './tokens';

export * from './app-themes';
export * from './colors';
export * from './font-sets';
export * from './tokens';

export type Theme = {
  genre: GenreId;
  mode: ThemeMode;
  scheme: Scheme;
  colors: Palette;
  fonts: FontSet;
  type: TypeScale;
  bar: BarColors;
};

export function makeTheme(g: Genre, wanted: Scheme, mode: ThemeMode = wanted): Theme {
  const scheme = schemeFor(g, wanted);
  return { genre: g.id, mode, scheme, colors: g.palettes[scheme], fonts: g.fonts, type: buildType(g.fonts), bar: barColors(g, scheme) };
}

const DEFAULT = makeTheme(genre('academia'), 'light');
const ThemeContext = createContext<Theme>(DEFAULT);
const ReadyContext = createContext(false);

const loaded = new Set<GenreId>();
const loading = new Map<GenreId, Promise<void>>();

/** Loads one genre's font files (once). Other genres' files are never fetched. */
export function loadGenreFonts(id: GenreId): Promise<void> {
  if (loaded.has(id)) return Promise.resolve();
  let p = loading.get(id);
  if (!p) {
    p = Font.loadAsync(GENRE_FONTS[id].assets())
      .catch(() => undefined) // a font that fails to load falls back to the system face
      .then(() => {
        loaded.add(id);
      });
    loading.set(id, p);
  }
  return p;
}

/** The scheme a mode resolves to on this device. */
export function useResolvedScheme(mode: ThemeMode): Scheme {
  const system = useColorScheme();
  return mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
}

/**
 * The reader's genre theme. Only the active genre's fonts are loaded; while a
 * newly picked genre's fonts load, the previous theme stays on screen so text
 * never flashes in a fallback face.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const wanted = useAppTheme((s) => s.genre);
  const mode = useAppTheme((s) => s.mode);
  const scheme = useResolvedScheme(mode);
  const [shown, setShown] = useState<GenreId | null>(() => (loaded.has(wanted) ? wanted : null));

  useEffect(() => {
    let live = true;
    void loadGenreFonts(wanted).then(() => {
      if (live) setShown(wanted);
    });
    return () => {
      live = false;
    };
  }, [wanted]);

  const value = useMemo<Theme>(() => makeTheme(genre(shown ?? wanted), scheme, mode), [shown, wanted, scheme, mode]);
  return (
    <ReadyContext.Provider value={shown !== null}>
      <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
    </ReadyContext.Provider>
  );
}

/** True once the active theme's fonts are ready. */
export const useThemeReady = () => useContext(ReadyContext);

/** The current genre by lamplight, for a subtree that needs a dark surround (camera). */
export function DarkTheme({ children }: { children: ReactNode }) {
  const t = useTheme();
  // Coastal has no dark variant: its camera surround borrows Minimalist Dark.
  const value = useMemo(() => {
    const g = genre(t.genre);
    return makeTheme(g.variants.includes('dark') ? g : genre('minimalist'), 'dark', 'dark');
  }, [t.genre]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Renders a subtree in a given theme (live previews in the theme picker). */
export function ThemeScope({ theme, children }: { theme: Theme; children: ReactNode }) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/** Palette-dependent styles defined once, memoised per theme. */
export function makeStyles<T>(factory: (theme: Theme) => T) {
  return function useStyles(): T {
    const theme = useTheme();
    return useMemo(() => factory(theme), [theme]);
  };
}

export const tokens = { spacing, radius, motion, layout };
export * from './story';
