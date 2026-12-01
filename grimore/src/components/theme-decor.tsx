import { useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { FitText } from '@/components/fit-text';
import { artFor } from '@/theme-art';
import { useTheme } from '@/theme';

/** The active theme's asset pack, with what its pieces need to draw. */
export function useArt() {
  const t = useTheme();
  return { art: artFor(t.genre), dark: t.scheme === 'dark', c: t.colors };
}

/**
 * The theme's page header: its own scene (never cropped from the library) with
 * the page title as live text in the calm centre.
 */
export function ThemeHeader({ title, height = 116, testID = 'theme-header' }: { title?: string; height?: number; testID?: string }) {
  const { art, dark, c } = useArt();
  const { colors, fonts } = useTheme();
  const [w, setW] = useState(0);
  return (
    <View testID={testID} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height, overflow: 'hidden', justifyContent: 'center' }}>
      {w ? (
        <View pointerEvents="none" style={{ position: 'absolute', inset: 0 }}>
          <art.Header width={w} height={height} dark={dark} c={c} />
        </View>
      ) : null}
      {title ? (
        // The title sits on a soft plate in the calm centre; it shrinks to fit, never truncates.
        <View style={{ alignSelf: 'center', width: '72%', paddingHorizontal: 12, paddingVertical: 2, borderRadius: 14, backgroundColor: colors.bg + 'CC' }} accessibilityRole="header">
          <FitText lines={1} max={32} min={18} align="center" style={{ fontFamily: fonts.display }}>
            {title}
          </FitText>
        </View>
      ) : null}
    </View>
  );
}

/** The theme's profile banner (richer scenery, a quiet centre for the avatar). */
export function ThemeBanner({ height }: { height: number }) {
  const { art, dark, c } = useArt();
  const [w, setW] = useState(0);
  return (
    <View testID="theme-banner" pointerEvents="none" onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ position: 'absolute', inset: 0, height }}>
      {w ? <art.Banner width={w} height={height} dark={dark} c={c} /> : null}
    </View>
  );
}

/** The small theme mark beside section titles. */
export function ThemeMark({ size = 14 }: { size?: number }) {
  const { art, dark, c } = useArt();
  const M = art.motifs[art.mark];
  return <M size={size} dark={dark} c={c} color={c.gold} />;
}

/** A divider ornament from the theme's pack. */
export function ThemeDivider({ width, variant = 0, style }: { width: number; variant?: 0 | 1; style?: StyleProp<ViewStyle> }) {
  const { art, dark, c } = useArt();
  const D = art.dividers[variant];
  return (
    <View style={[{ alignItems: 'center' }, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <D width={width} dark={dark} c={c} />
    </View>
  );
}

/** Theme corner ornaments on a card (top-left and bottom-right), kept out of the text area. */
export function ThemeCorners({ size = 26, variant = 0 }: { size?: number; variant?: 0 | 1 }) {
  const { art, dark, c } = useArt();
  const C = art.corners[variant];
  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', left: 4, top: 4 }}>
        <C size={size} dark={dark} c={c} />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', right: 4, bottom: 4, transform: [{ rotate: '180deg' }] }}>
        <C size={size} dark={dark} c={c} />
      </View>
    </>
  );
}

/** The theme's empty-state illustration. */
export function ThemeEmpty({ size = 120 }: { size?: number }) {
  const { art, dark, c } = useArt();
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <art.Empty size={size} dark={dark} c={c} />
    </View>
  );
}

/** A theme avatar frame drawn around a ring of `size`. */
export function ThemeFrame({ size, variant, offset = 0 }: { size: number; variant: 0 | 1; offset?: number }) {
  const { art, dark, c } = useArt();
  const F = art.frames[variant];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: offset, top: offset }}>
      <F size={size} dark={dark} c={c} />
    </View>
  );
}
