import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { View } from 'react-native';

import { CheckIcon } from '@/components/icons';
import { Press, Segmented, Text, toast } from '@/components/ui';
import { SCENES, toScene } from '@/components/library-scenes';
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
  type ThemeMode,
} from '@/theme';

/** "CormorantGaramond_700Bold" -> "Cormorant Garamond". */
const fontLabel = (f: string) => f.split('_')[0].replace('IBMPlex', 'IBM Plex ').replace(/([a-z])([A-Z])/g, '$1 $2');

/** A miniature screen in the theme: title, a card, a button and the tab bar. */
function MiniScreen({ title }: { title: string }) {
  const { colors, fonts, bar } = useTheme();
  return (
    <View style={{ flex: 1, borderRadius: 14, backgroundColor: colors.bg, padding: 12, gap: 8, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' }}>
      <Text style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 27, color: colors.ink }} numberOfLines={1}>
        {title}
      </Text>
      <View style={{ borderRadius: 10, backgroundColor: colors.surface, padding: 10, gap: 2, borderWidth: 1, borderColor: colors.line }}>
        <Text style={{ fontFamily: fonts.serifBold, fontSize: 15, lineHeight: 19 }} numberOfLines={1}>
          The book you&apos;re reading
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          Page 142 of 380
        </Text>
        <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.surface2, marginTop: 6 }}>
          <View style={{ width: '37%', height: 4, borderRadius: 2, backgroundColor: colors.accent }} />
        </View>
      </View>
      <View style={{ height: 30, borderRadius: 15, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Text variant="caption" color={colors.onAccent} style={{ fontFamily: fonts.semibold }}>
          Update page
        </Text>
      </View>
      <View style={{ marginTop: 'auto', height: 26, borderRadius: 13, backgroundColor: bar.bg, borderWidth: 1, borderColor: bar.edge, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' }}>
        {[bar.idle, bar.idle, bar.active, bar.idle, bar.idle].map((c, i) => (
          <View key={i} style={{ width: i === 2 ? 12 : 7, height: i === 2 ? 12 : 7, borderRadius: 6, backgroundColor: c }} />
        ))}
      </View>
    </View>
  );
}

/** One line of the "what changes" list. */
function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 2 }}>
      <Text variant="micro" tone="faint">
        {label}
      </Text>
      {children}
    </View>
  );
}

/** A colour square for the swatch row and the list. */
const Dot = ({ c, size = 16, edge }: { c: string; size?: number; edge: string }) => <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c, borderWidth: 1, borderColor: edge }} />;

/**
 * The theme catalogue inside Customize. One large live preview of the theme in
 * use, with what it changes spelled out (colours, fonts, library room, frames),
 * a Light / Dark / System switch, then one plain row per theme. Choosing a
 * different theme family also sets its matching library; switching Light/Dark
 * never changes the library.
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
  // The list shows each theme in its own font: those files are fetched only while the picker is open.
  const [, setFontsTick] = useState(0);
  useEffect(() => {
    let live = true;
    void Promise.all(GENRES.map((g) => loadGenreFonts(g.id))).then(() => live && setFontsTick((n) => n + 1));
    return () => {
      live = false;
    };
  }, []);

  const save = useMutation({
    mutationFn: async (v: { genre: GenreId; mode: ThemeMode }) => {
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

  const g = genre(current);
  const single = g.variants.length === 1;
  const pickFamily = (id: GenreId) => {
    if (id === current) return;
    const next = genre(id);
    pairLibrary.mutate(next.library);
    // Keep Light / Dark / System when the theme has both; otherwise use its only version.
    save.mutate({ genre: id, mode: next.variants.length === 1 ? next.variants[0] : g.variants.length === 1 ? 'system' : mode });
  };
  const pickMode = (m: ThemeMode) => {
    if (m !== mode) save.mutate({ genre: current, mode: m });
  };

  const shown = schemeFor(g, scheme);
  const room = SCENES[toScene(g.library) ?? 'fantasy'];
  const p = g.palettes[shown];

  const row = (x: Genre) => {
    const on = x.id === current;
    const s = schemeFor(x, scheme);
    const pal = x.palettes[s];
    const only = x.variants.length === 1 ? (x.variants[0] === 'dark' ? 'Dark only' : 'Light only') : null;
    return (
      <Press
        key={x.id}
        testID={`theme-${x.id}`}
        accessibilityRole="radio"
        accessibilityLabel={`${x.name}${on ? ', in use' : ''}`}
        accessibilityState={{ selected: on, checked: on }}
        onPress={() => pickFamily(x.id)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 64, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.tile, borderWidth: 2, borderColor: on ? colors.accent : colors.line, backgroundColor: colors.surface }}
      >
        <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: pal.bg, borderWidth: 1, borderColor: pal.line, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <Text style={{ fontFamily: x.fonts.display, fontSize: 22, lineHeight: 26, color: pal.ink }}>Aa</Text>
          <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 6, flexDirection: 'row' }}>
            <View style={{ flex: 1, backgroundColor: pal.accent }} />
            <View style={{ flex: 1, backgroundColor: pal.gold }} />
          </View>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {x.name}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {x.blurb}
            {only ? ` · ${only}` : ''}
          </Text>
        </View>
        {x.tier === 'premium' && paywalls ? (
          <Text variant="micro" tone="accent">
            Premium
          </Text>
        ) : null}
        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: on ? colors.accent : colors.lineStrong, backgroundColor: on ? colors.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {on ? <CheckIcon size={13} weight="bold" color={colors.onAccent} /> : null}
        </View>
      </Press>
    );
  };

  return (
    <View testID="theme-picker" style={{ gap: spacing.lg }}>
      {/* What the theme in use looks like, and what it changes. */}
      <View testID="theme-current" style={{ borderRadius: radius.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, padding: spacing.md, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={{ flex: 1, minWidth: 0, height: 220 }}>
            <ThemeScope theme={makeTheme(g, shown, shown)}>
              <MiniScreen title={themeName(g, shown)} />
            </ThemeScope>
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: spacing.sm }}>
            <Fact label="Colours">
              <View style={{ flexDirection: 'row', gap: 4, flexWrap: 'wrap' }}>
                {[p.bg, p.surface, p.ink, p.accent, p.gold].map((c, i) => (
                  <Dot key={i} c={c} edge={colors.line} />
                ))}
              </View>
            </Fact>
            <Fact label="Titles">
              <Text variant="small" numberOfLines={1} style={{ fontFamily: g.fonts.display, fontSize: 16 }}>
                {fontLabel(g.fonts.display)}
              </Text>
            </Fact>
            <Fact label="Text">
              <Text variant="small" numberOfLines={1} style={{ fontFamily: g.fonts.regular }}>
                {fontLabel(g.fonts.regular)}
              </Text>
            </Fact>
            <Fact label="Library room">
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Image source={room.image} style={{ width: 28, height: 28, borderRadius: 6 }} contentFit="cover" />
                <Text variant="small" numberOfLines={1} style={{ flex: 1 }}>
                  {room.name}
                </Text>
              </View>
            </Fact>
            <Fact label="Theme frames">
              <Text variant="small" numberOfLines={2}>
                {g.frames.join(', ')}
              </Text>
            </Fact>
          </View>
        </View>
        {single ? (
          <Text variant="caption" tone="muted" testID="theme-single-mode">
            {g.name} comes only in {g.variants[0]} mode.
          </Text>
        ) : (
          <Segmented<ThemeMode> value={mode} onChange={pickMode} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System' }]} />
        )}
        <Press accessibilityRole="link" onPress={() => router.push({ pathname: '/theme-board', params: { theme: current, scheme: shown } })} style={{ alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' }}>
          <Text variant="small" tone="accent" style={{ fontFamily: fonts.semibold }}>
            See the full theme board
          </Text>
        </Press>
      </View>

      <View style={{ gap: spacing.sm }}>
        <Text variant="h2">Free</Text>
        {GENRES.filter((x) => x.tier === 'free').map(row)}
      </View>
      <View style={{ gap: spacing.sm }}>
        <Text variant="h2">Premium</Text>
        <Text variant="caption" tone="muted">
          {paywalls ? 'Unlock with points or in the shop.' : 'Free while Grimore is in testing.'}
        </Text>
        {GENRES.filter((x) => x.tier === 'premium').map(row)}
      </View>
      <Text variant="caption" tone="faint">
        Changing theme also moves your library to its room. You can pick another room in the Library tab.
      </Text>
    </View>
  );
}
