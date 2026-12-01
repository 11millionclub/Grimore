import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { CheckIcon } from '@/components/icons';
import { Press, Text, toast } from '@/components/ui';
import { useMyId, usePaywalls } from '@/hooks/queries';
import { toAppError } from '@/lib/errors';
import { qk } from '@/lib/query-client';
import { saveCorner } from '@/services/corner';
import { updatePreferences } from '@/services/profile';
import {
  GENRES,
  ThemeScope,
  genre,
  loadGenreFonts,
  makeTheme,
  radius,
  schemeFor,
  spacing,
  themeName,
  themeValue,
  useAppTheme,
  useResolvedScheme,
  useTheme,
  type Genre,
  type GenreId,
  type Scheme,
  type ThemeMode,
} from '@/theme';

/** A small live screen in the genre: its fonts, page, card, button and tab bar. */
function Preview({ g, name }: { g: Genre; name: string }) {
  const { colors, fonts, bar } = useTheme();
  return (
    <View style={{ borderRadius: radius.tile, backgroundColor: colors.bg, padding: 12, gap: 8, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' }}>
      <Text style={{ fontFamily: fonts.display, fontSize: 20, lineHeight: 25 }} numberOfLines={1}>
        {name}
      </Text>
      <View style={{ borderRadius: 10, backgroundColor: colors.surface, padding: 10, gap: 2, borderWidth: 1, borderColor: colors.line }}>
        <Text style={{ fontFamily: fonts.serifBold, fontSize: 16, lineHeight: 20 }} numberOfLines={1}>
          The book you&apos;re reading
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {g.blurb}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <View style={{ flex: 1, minWidth: 0, height: 30, borderRadius: 15, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
          <Text variant="caption" numberOfLines={1} color={colors.onAccent} style={{ fontFamily: fonts.semibold }}>
            Read
          </Text>
        </View>
        <View style={{ height: 30, paddingHorizontal: 10, borderRadius: 15, backgroundColor: bar.bg, borderWidth: 1, borderColor: bar.edge, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: bar.active }} />
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: bar.idle }} />
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.gold }} />
        </View>
      </View>
    </View>
  );
}


/**
 * The theme catalogue inside Customize (V2 spec, sections 2-3): a direct choice,
 * no checkbox. Every tile has the same size. Choosing a different theme family
 * also sets its matching library as the default; switching Light/Dark within a
 * family never changes the library. The library can then be changed on its own.
 */
export function ThemePicker() {
  const { colors, fonts } = useTheme();
  const me = useMyId()!;
  const qc = useQueryClient();
  const paywalls = usePaywalls();
  const current = useAppTheme((s) => s.genre);
  const mode = useAppTheme((s) => s.mode);
  const setTheme = useAppTheme((s) => s.set);
  const scheme = useResolvedScheme(mode);
  const [width, setWidth] = useState(0);
  // Previews need every theme's fonts; they are fetched only while the picker is open.
  const [, setFontsTick] = useState(0);
  useEffect(() => {
    let live = true;
    void Promise.all(GENRES.map((g) => loadGenreFonts(g.id))).then(() => live && setFontsTick((n) => n + 1));
    return () => {
      live = false;
    };
  }, []);

  const save = useMutation({
    mutationFn: async (v: { genre: GenreId; mode: ThemeMode; library: string | null }) => {
      await updatePreferences(me, { app_theme: themeValue(v.genre, v.mode) });
    },
    onMutate: (v) => {
      const before = { genre: current, mode };
      setTheme(v.genre, v.mode);
      return { before };
    },
    onSuccess: (_d, v) => {
      useAppTheme.getState().setAccountValue(themeValue(v.genre, v.mode));
      void qc.invalidateQueries({ queryKey: qk.preferences });
    },
    onError: (e, _v, ctx) => {
      const err = toAppError(e);
      if (err.code === '22023' || /unknown_item/i.test(`${err.code} ${err.message}`)) return;
      if (ctx) setTheme(ctx.before.genre, ctx.before.mode);
      toast(err.message);
    },
  });
  // A new theme family brings its library as the new default.
  const pairLibrary = useMutation({
    mutationFn: (library: string) => saveCorner(me, { library }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.corner(me) }),
  });

  const pick = (g: GenreId, s: Scheme) => {
    if (g === current && schemeFor(genre(g), scheme) === s && mode !== 'system') return;
    if (g !== current) pairLibrary.mutate(genre(g).library);
    save.mutate({ genre: g, mode: s, library: null });
  };

  // Two equal columns (three on wide screens): every tile, Dystopian included, has the same size.
  const cols = width >= 700 ? 3 : 2;
  const tileW = width ? Math.floor((width - spacing.md * (cols - 1)) / cols) : 0;

  const card = (g: Genre, s: Scheme) => {
    const on = g.id === current && (g.variants.length === 1 || schemeFor(g, scheme) === s);
    const name = themeName(g, s);
    return (
      <Press
        key={`${g.id}-${s}`}
        testID={`theme-${g.id}-${s}`}
        accessibilityLabel={`${name}${on ? ', in use' : ''}`}
        accessibilityState={{ selected: on }}
        onPress={() => pick(g.id, s)}
        style={{ width: tileW, gap: 6 }}
      >
        <View style={{ borderRadius: radius.tile + 2, borderWidth: 2, borderColor: on ? colors.accent : 'transparent', padding: 2 }}>
          <ThemeScope theme={makeTheme(g, s, s)}>
            <Preview g={g} name={name} />
          </ThemeScope>
          {on ? (
            <View style={{ position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <CheckIcon size={14} weight="bold" color={colors.onAccent} />
            </View>
          ) : null}
        </View>
        <Text numberOfLines={1} style={{ fontFamily: on ? fonts.semibold : fonts.medium, fontSize: 14 }}>
          {name}
        </Text>
      </Press>
    );
  };

  const section = (title: string, list: Genre[], note: string) => (
    <View style={{ gap: spacing.sm, marginBottom: spacing.xl }}>
      <Text variant="h2">{title}</Text>
      <Text variant="caption" tone="muted">
        {note}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>{tileW ? list.flatMap((g) => g.variants.map((s) => card(g, s))) : null}</View>
    </View>
  );

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} testID="theme-picker">
      <Press accessibilityRole="link" onPress={() => router.push({ pathname: '/theme-board', params: { theme: current, scheme } })} style={{ alignSelf: 'flex-start', marginBottom: spacing.md, minHeight: 36, justifyContent: 'center' }}>
        <Text variant="small" tone="accent" style={{ fontFamily: fonts.semibold }}>
          See this theme&apos;s board: header, motifs, frames, palette and type
        </Text>
      </Press>
      {section('Free', GENRES.filter((g) => g.tier === 'free'), 'Included for everyone.')}
      {section('Premium', GENRES.filter((g) => g.tier === 'premium'), paywalls ? 'Unlock with points or in the shop.' : 'Free while Grimore is in testing.')}
    </View>
  );
}
