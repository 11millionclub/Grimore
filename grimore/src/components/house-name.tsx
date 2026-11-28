import type { StyleProp, TextStyle } from 'react-native';

import { FitText } from '@/components/fit-text';
import { useTheme } from '@/theme';
import { HOUSE_NAMES, type HouseId } from '@/theme/houses';

/**
 * A House name that always fits its box: one line, never broken or clipped,
 * shrinking from `size` (down to `min`) when the space or the theme's font
 * needs it. Proper noun, never translated or forced to upper case.
 */
export function HouseName({ house, size, min = 10, color, display = true, style, align }: { house: HouseId; size: number; min?: number; color?: string; display?: boolean; style?: StyleProp<TextStyle>; align?: 'left' | 'center' | 'right' }) {
  const { fonts } = useTheme();
  return (
    <FitText lines={1} max={size} min={min} lineHeight={1.2} color={color} align={align} testID={`house-name-${house}`} style={[{ fontFamily: display ? fonts.display : fonts.semibold }, style]}>
      {HOUSE_NAMES[house]}
    </FitText>
  );
}
