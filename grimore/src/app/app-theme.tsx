import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { CheckIcon } from '@/components/icons';
import { Press, Screen, Segmented, Text, toast } from '@/components/ui';
import { useMyId } from '@/hooks/queries';
import { toAppError } from '@/lib/errors';
import { qk } from '@/lib/query-client';
import { updatePreferences } from '@/services/profile';
import {
  GENRES,
  ThemeScope,
  loadGenreFonts,
  makeTheme,
  radius,
  spacing,
  themeValue,
  useAppTheme,
  useResolvedScheme,
  useTheme,
  type Genre,
  type GenreId,
  type ThemeMode,
} from '@/theme';

/** A small live screen in the genre: its fonts, page, card, button and tab bar. */
function Preview({ g }: { g: Genre }) {
  const { colors, fonts, bar } = useTheme();
  return (
    <View style={{ borderRadius: radius.tile, backgroundColor: colors.bg, padding: 12, gap: 8, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' }}>
      <Text style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 26 }} numberOfLines={1}>
        {g.name}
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
        <View style={{ flex: 1, height: 30, borderRadius: 15, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="small" color={colors.onAccent} style={{ fontFamily: fonts.semibold }}>
            Update page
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

const MODES: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

/** Themes by book genre: fonts and colours, each in a light and a dark mode. */
export default function AppThemeScreen() {
  const { colors, fonts } = useTheme();
  const me = useMyId()!;
  const qc = useQueryClient();
  const current = useAppTheme((s) => s.genre);
  const mode = useAppTheme((s) => s.mode);
  const setTheme = useAppTheme((s) => s.set);
  const scheme = useResolvedScheme(mode);
  // Previews need every genre's fonts; they are fetched only while this screen is open.
  const [, setFontsTick] = useState(0);
  useEffect(() => {
    let live = true;
    void Promise.all(GENRES.map((g) => loadGenreFonts(g.id))).then(() => live && setFontsTick((n) => n + 1));
    return () => {
      live = false;
    };
  }, []);
  const previews = useMemo(() => GENRES.map((g) => ({ g, theme: makeTheme(g, scheme, mode) })), [scheme, mode]);

  const save = useMutation({
    mutationFn: (v: { genre: GenreId; mode: ThemeMode }) => updatePreferences(me, { app_theme: themeValue(v.genre, v.mode) }),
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
      // Before the genre-themes migration is applied the account cannot store the new
      // value yet; the choice still applies on this device.
      if (err.code === '22023' || /unknown_item/i.test(`${err.code} ${err.message}`)) return;
      if (ctx) setTheme(ctx.before.genre, ctx.before.mode);
      toast(err.message);
    },
  });

  const pick = (g: GenreId, m: ThemeMode) => {
    if (g === current && m === mode) return;
    save.mutate({ genre: g, mode: m });
  };

  return (
    <Screen title="App theme" back>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.sm, marginBottom: spacing.lg }}>
        <Text variant="callout" tone="muted">
          Each theme is inspired by a kind of book, with its own fonts and colours.
        </Text>
        <Segmented value={mode} onChange={(m) => pick(current, m)} options={MODES} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.xl }}>
        {previews.map(({ g, theme }) => {
          const on = g.id === current;
          return (
            <Press
              key={g.id}
              testID={`theme-${g.id}`}
              accessibilityLabel={`${g.name}${on ? ', in use' : ''}`}
              accessibilityState={{ selected: on }}
              onPress={() => pick(g.id, mode)}
              style={{ flexGrow: 1, flexBasis: 260, gap: 6 }}
            >
              <View style={{ borderRadius: radius.tile + 2, borderWidth: 2, borderColor: on ? colors.gold : 'transparent', padding: 2 }}>
                <ThemeScope theme={theme}>
                  <Preview g={g} />
                </ThemeScope>
                {on ? (
                  <View style={{ position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                    <CheckIcon size={14} weight="bold" color={colors.onAccent} />
                  </View>
                ) : null}
              </View>
              <Text style={{ fontFamily: on ? fonts.semibold : fonts.medium, fontSize: 14 }}>{g.name}</Text>
            </Press>
          );
        })}
      </View>
    </Screen>
  );
}
