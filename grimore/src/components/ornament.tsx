import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path, Polygon } from 'react-native-svg';

import { FitText } from '@/components/fit-text';
import { Text } from '@/components/ui';
import { GILT, useTheme } from '@/theme';

/** A gilt rule with a lozenge in the middle and small scrolls either side. */
export function GiltDivider({ width = 240, color: colorProp, style }: { width?: number; color?: string; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const color = colorProp ?? colors.gold;
  const c = width / 2;
  return (
    <View style={[{ alignItems: 'center' }, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={16}>
        <Path d={`M 4 8 L ${c - 22} 8 M ${c + 22} 8 L ${width - 4} 8`} stroke={color} strokeWidth={1} opacity={0.8} />
        <Path d={`M ${c - 22} 8 q 6 -6 10 0 q -4 5 -8 1`} stroke={color} strokeWidth={1} fill="none" />
        <Path d={`M ${c + 22} 8 q -6 -6 -10 0 q 4 5 8 1`} stroke={color} strokeWidth={1} fill="none" />
        <Polygon points={`${c},2 ${c + 6},8 ${c},14 ${c - 6},8`} fill={color} />
      </Svg>
    </View>
  );
}

/**
 * A dark plaque with a double gold border and pointed ends, like the name
 * plates on the library paintings.
 */
export function Cartouche({ children, size = 'md', style }: { children: ReactNode; size?: 'sm' | 'md' | 'lg'; style?: StyleProp<ViewStyle> }) {
  const h = size === 'lg' ? 56 : size === 'md' ? 40 : 30;
  return (
    <View style={[{ height: h, flexDirection: 'row', alignItems: 'center', alignSelf: 'center' }, style]}>
      <Diamond size={h * 0.28} />
      <View style={{ height: h, paddingHorizontal: h * 0.55, justifyContent: 'center', borderRadius: h / 2, backgroundColor: 'rgba(28,19,13,0.92)', borderWidth: 1.5, borderColor: GILT.gold, marginHorizontal: -h * 0.08 }}>
        <View pointerEvents="none" style={{ position: 'absolute', top: 3, left: 3, right: 3, bottom: 3, borderRadius: h / 2, borderWidth: 0.75, borderColor: GILT.champagne, opacity: 0.45 }} />
        {children}
      </View>
      <Diamond size={h * 0.28} />
    </View>
  );
}

function Diamond({ size }: { size: number }) {
  return <View style={{ width: size, height: size, transform: [{ rotate: '45deg' }], backgroundColor: GILT.gold, borderWidth: 1, borderColor: GILT.champagne, zIndex: 1 }} />;
}

/** Cartouche text in the display serif. */
export function CartoucheText({ children, size = 16 }: { children: ReactNode; size?: number }) {
  const { fonts } = useTheme();
  return (
    <Text numberOfLines={1} style={{ fontFamily: fonts.serifBold, fontSize: size, lineHeight: size * 1.2, letterSpacing: 0.6, color: GILT.ivory }}>
      {children}
    </Text>
  );
}

/**
 * Profile tabs as a gilt rail in the theme's colours: the open tab is set in
 * the bold serif with a lozenge under it.
 */
export function GildedTabs<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  const { colors, fonts } = useTheme();
  const [w, setW] = useState(0);
  // Too many tabs for the width (six on a phone): they scroll sideways at a readable size instead of shrinking.
  const scroll = !!w && w / options.length < 72;
  const tabs = options.map((o) => {
    const on = o.value === value;
    return (
      <Pressable key={o.value} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)} style={scroll ? { height: 40, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' } : { flex: 1, height: 40, alignItems: 'center', justifyContent: 'center' }}>
        {scroll ? (
          <Text numberOfLines={1} color={on ? colors.ink : colors.muted} style={{ fontFamily: on ? fonts.serifBold : fonts.serif, fontSize: 16 }}>
            {o.label}
          </Text>
        ) : (
          <View style={{ alignSelf: 'stretch', paddingHorizontal: 3 }}>
            <FitText lines={1} max={!w || w < 460 ? 16 : 19} min={11} align="center" color={on ? colors.ink : colors.muted} style={{ fontFamily: on ? fonts.serifBold : fonts.serif }}>
              {o.label}
            </FitText>
          </View>
        )}
        {on ? <View style={{ position: 'absolute', bottom: scroll ? -4 : -8, width: 9, height: 9, transform: [{ rotate: '45deg' }], backgroundColor: colors.gold, borderWidth: 1, borderColor: colors.surface2 }} /> : null}
      </Pressable>
    );
  });
  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.gold, backgroundColor: colors.surface2, paddingVertical: 4 }}
    >
      {scroll ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 8 }} style={{ overflow: 'visible' }}>
          {tabs}
        </ScrollView>
      ) : (
        tabs
      )}
    </View>
  );
}
