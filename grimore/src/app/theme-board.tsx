import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { FramedAvatar } from '@/components/corner';
import { ThemeBanner, ThemeCorners, ThemeDivider, ThemeEmpty, ThemeHeader, useArt } from '@/components/theme-decor';
import { Btn, Chip, Screen, SectionHead, Text } from '@/components/ui';
import { useMyProfile } from '@/hooks/queries';
import { parseColor } from '@/theme/contrast';
import { ThemeScope, genre, loadGenreFonts, makeTheme, radius, schemeFor, spacing, themeName, useTheme, type GenreId, type Scheme } from '@/theme';

/**
 * One theme's visual board (V2 spec, sections 15-19): its header, profile
 * banner, every motif as its own asset, dividers, corners, empty state, the
 * five frame choices, themed UI samples, the palette with exact HEX/RGB tokens
 * and a typography specimen. Shown in the chosen theme, light or dark.
 */
export default function ThemeBoard() {
  const params = useLocalSearchParams<{ theme?: string; scheme?: Scheme }>();
  const current = useTheme();
  const g = genre(params.theme ?? current.genre);
  const scheme = schemeFor(g, params.scheme ?? current.scheme);
  const [, setReady] = useState(0);
  useEffect(() => {
    void loadGenreFonts(g.id as GenreId).then(() => setReady((n) => n + 1));
  }, [g.id]);
  return (
    <ThemeScope theme={makeTheme(g, scheme, scheme)}>
      <Board name={themeName(g, scheme)} />
    </ThemeScope>
  );
}

function Swatch({ name, hex }: { name: string; hex: string }) {
  const { colors, fonts } = useTheme();
  let rgb = '';
  try {
    rgb = parseColor(hex, colors.bg).join(', ');
  } catch {
    rgb = '';
  }
  return (
    <View style={{ width: '47%', flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <View style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: hex, borderWidth: 1, borderColor: colors.line }} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="small" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>
          {name}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1} style={{ fontFamily: fonts.mono }}>
          {hex.toUpperCase()} · {rgb}
        </Text>
      </View>
    </View>
  );
}

function Board({ name }: { name: string }) {
  const { colors, fonts, type, genre: themeId } = useTheme();
  const { art, dark, c } = useArt();
  const themeFrames = genre(themeId).frames;
  const profile = useMyProfile();
  const p = profile.data;
  const [w, setW] = useState(0);
  const inner = Math.max(0, w - spacing.lg * 2);
  return (
    <Screen title={name} back>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ gap: spacing.xl, paddingBottom: spacing.xl }}>
        <View style={{ gap: spacing.sm }}>
          <SectionHead title="Header" />
          <ThemeHeader title="Page title" />
        </View>

        <View style={{ gap: spacing.sm }}>
          <SectionHead title="Profile banner" />
          <View style={{ height: 150 }}>
            <ThemeBanner height={150} />
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          <SectionHead title="Motifs" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.base, paddingHorizontal: spacing.lg }}>
            {Object.entries(art.motifs).map(([key, M]) => (
              <View key={key} style={{ width: 96, alignItems: 'center', gap: 4 }} testID={`motif-${key}`}>
                <View style={{ height: 64, justifyContent: 'center' }}>
                  <M size={56} dark={dark} c={c} />
                </View>
                <Text variant="caption" tone="muted">
                  {key}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={{ gap: spacing.md, paddingHorizontal: spacing.lg }}>
          <SectionHead title="Dividers and corners" />
          {inner ? <ThemeDivider width={inner} variant={0} /> : null}
          {inner ? <ThemeDivider width={inner} variant={1} /> : null}
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            {[0, 1].map((v) => (
              <View key={v} style={{ flex: 1, height: 90, borderRadius: radius.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}>
                <ThemeCorners variant={v as 0 | 1} />
              </View>
            ))}
          </View>
        </View>

        <View style={{ gap: spacing.sm, alignItems: 'center' }}>
          <SectionHead title="Empty state" />
          <ThemeEmpty size={160} />
        </View>

        <View style={{ gap: spacing.sm }}>
          <SectionHead title="Avatar frames" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.md, paddingHorizontal: spacing.lg }}>
            {['black', 'white', 'gold', 'theme-a', 'theme-b'].map((f) => (
              <View key={f} style={{ alignItems: 'center', gap: 4 }}>
                <FramedAvatar frame={f} uri={p?.avatar_url} name={p?.display_name ?? 'Reader'} size={50} />
                <Text variant="caption" tone="muted">
                  {f === 'theme-a' ? themeFrames[0] : f === 'theme-b' ? themeFrames[1] : f[0].toUpperCase() + f.slice(1)}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={{ gap: spacing.md, paddingHorizontal: spacing.lg }}>
          <SectionHead title="Themed UI" />
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Btn style={{ flex: 1 }}>Primary</Btn>
            <Btn variant="secondary" style={{ flex: 1 }}>
              Secondary
            </Btn>
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Chip active>Selected</Chip>
            <Chip>Option</Chip>
          </View>
          <View style={{ borderRadius: radius.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.gold, padding: spacing.lg, gap: 4 }}>
            <ThemeCorners />
            <Text variant="title">A card</Text>
            <Text variant="callout" tone="muted">
              Cards keep their shape in every theme; the theme adds colour and a few corner ornaments outside the text.
            </Text>
          </View>
        </View>

        <View style={{ gap: spacing.md, paddingHorizontal: spacing.lg }}>
          <SectionHead title="Palette" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
            {(
              [
                ['appBackground', colors.bg],
                ['surface', colors.surface],
                ['surfaceMuted', colors.surface2],
                ['textPrimary', colors.ink],
                ['textSecondary', colors.muted],
                ['accentPrimary', colors.accent],
                ['textOnAccent', colors.onAccent],
                ['accentSoft', colors.accentSoft],
                ['metallic', colors.gold],
                ['border', colors.line],
                ['success', colors.good],
                ['error', colors.danger],
              ] as const
            ).map(([n, hex]) => (
              <Swatch key={n} name={n} hex={hex} />
            ))}
          </View>
        </View>

        <View style={{ gap: spacing.sm, paddingHorizontal: spacing.lg }} testID="type-specimen">
          <SectionHead title="Typography" />
          <Text style={type.display}>Display title</Text>
          <Text variant="h2">Section heading</Text>
          <Text variant="body">Body copy stays highly readable in every theme: the theme speaks through its display face, weight and colour.</Text>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 15 }}>Button label</Text>
          <Text variant="caption" tone="muted">
            Metadata · 12 px · {fonts.display.split('_')[0]} / {fonts.regular.split('_')[0]}
          </Text>
        </View>
      </View>
    </Screen>
  );
}
