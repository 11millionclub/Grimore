import { useMemo, useState } from 'react';
import { View, type LayoutChangeEvent, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { Text } from '@/components/ui';

const REF = 100;

/**
 * Big text sized from the space it has: the font size is the largest (between
 * `min` and `max`) at which the longest word still fits on one line, so lines
 * only ever break between words, never inside one. Works on web too, where
 * adjustsFontSizeToFit does nothing. Words are measured once, off screen, at a
 * reference size and scaled.
 *
 * With `lines={1}` the whole text is kept on one line (House names, labels).
 */
export function FitText({
  children,
  max,
  min = 12,
  lines,
  lineHeight = 1.12,
  style,
  color,
  containerStyle,
  testID,
  align,
  sizeFor,
}: {
  children: string;
  /** Size the text as if it said this (a counter sized for its final value). */
  sizeFor?: string;
  max: number;
  min?: number;
  lines?: 1;
  lineHeight?: number;
  style?: StyleProp<TextStyle>;
  color?: string;
  containerStyle?: StyleProp<ViewStyle>;
  testID?: string;
  align?: 'left' | 'center' | 'right';
}) {
  const basis = sizeFor ?? children;
  const words = useMemo(() => (lines === 1 ? [basis] : basis.split(/\s+/).filter(Boolean)), [basis, lines]);
  const [avail, setAvail] = useState(0);
  const [widths, setWidths] = useState<Record<string, number>>({});
  const widest = words.reduce((m, w) => Math.max(m, widths[w] ?? 0), 0);
  const measured = words.every((w) => widths[w] !== undefined);
  // A hair under the exact fit, so rounding never pushes a word onto two lines.
  const size = measured && avail > 0 && widest > 0 ? Math.max(min, Math.min(max, Math.floor(((REF * avail) / widest) * 0.97))) : null;

  const onBox = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (Math.abs(w - avail) > 0.5) setAvail(w);
  };
  const onWord = (w: string) => (e: LayoutChangeEvent) => {
    const width = e.nativeEvent.layout.width;
    setWidths((m) => (m[w] === width ? m : { ...m, [w]: width }));
  };

  return (
    <View onLayout={onBox} style={[{ width: '100%' }, containerStyle]} testID={testID}>
      {/* A 0x0 clipping box, so the wide measuring row never widens the page. */}
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, overflow: 'hidden' }}>
        <View style={{ width: 10000, flexDirection: 'row', opacity: 0 }}>
          {words.map((w) => (
          <Text key={w} onLayout={onWord(w)} numberOfLines={1} style={[style, { fontSize: REF, lineHeight: REF * lineHeight, flexShrink: 0, alignSelf: 'flex-start' }]}>
            {w}
          </Text>
          ))}
        </View>
      </View>
      <Text
        color={color}
        align={align}
        numberOfLines={lines}
        style={[style, { fontSize: size ?? min, lineHeight: (size ?? min) * lineHeight, opacity: size === null ? 0 : 1 }]}
      >
        {children}
      </Text>
    </View>
  );
}
