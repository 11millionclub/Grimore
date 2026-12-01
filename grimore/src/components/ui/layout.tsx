import { useEffect, type ReactNode } from 'react';
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  FadeInDown,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { radius, spacing, useTheme } from '@/theme';

import { Btn } from './button';
import { Press } from './press';
import { ThemeEmpty, ThemeMark } from '@/components/theme-decor';

import { Text } from './text';

export function Progress({ value, height = 4, style, color }: { value: number; height?: number; style?: StyleProp<ViewStyle>; color?: string }) {
  const { colors } = useTheme();
  const v = Math.max(0, Math.min(1, value || 0));
  // Drive the width from a shared value so it follows data that arrives after the first render.
  const w = useSharedValue(v * 100);
  useEffect(() => {
    w.value = withSpring(v * 100, { damping: 30, stiffness: 120 });
  }, [v, w]);
  const fill = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
      style={[{ height, borderRadius: height, backgroundColor: colors.surface3, overflow: 'hidden' }, style]}
    >
      <Animated.View style={[{ height: '100%', borderRadius: height, backgroundColor: color ?? colors.accent }, fill]} />
    </View>
  );
}

/** Gilt fleuron: a small lozenge with a curl either side, used before headings and as a rule. */
export function Fleuron({ size = 14, color }: { size?: number; color?: string }) {
  const { colors } = useTheme();
  const c = color ?? colors.gold;
  return (
    <Svg width={size * 2} height={size} viewBox="0 0 28 14">
      <Path d="M14 2 L18 7 L14 12 L10 7 Z" fill={c} />
      <Path d="M9 7 C6 3, 2 4, 3 7 C4 9, 6 8, 5.5 7" stroke={c} strokeWidth={1.1} fill="none" strokeLinecap="round" />
      <Path d="M19 7 C22 3, 26 4, 25 7 C24 9, 22 8, 22.5 7" stroke={c} strokeWidth={1.1} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

/** Small gilt mark under page titles: a fleuron trailing into a hairline. */
export function Flourish({ style, centered }: { style?: StyleProp<ViewStyle>; centered?: boolean }) {
  const { colors } = useTheme();
  const rule = <View style={{ width: 44, height: 1, backgroundColor: colors.gold, opacity: 0.5 }} />;
  return (
    <View
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: centered ? 'center' : 'flex-start' }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {centered ? rule : null}
      <Fleuron size={10} />
      {rule}
    </View>
  );
}

export function SectionHead({ title, action, onAction, accessory }: { title: string; action?: string; onAction?: () => void; /** A small control beside the title (e.g. an info button). */ accessory?: ReactNode }) {
  const { fonts } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, marginBottom: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 1 }}>
        <ThemeMark size={16} />
        <Text variant="h2" accessibilityRole="header" numberOfLines={1} style={{ flexShrink: 1, fontSize: 22 }}>
          {title}
        </Text>
        {accessory}
      </View>
      {action ? (
        <Press onPress={onAction} accessibilityRole="button" hitSlop={8}>
          <Text variant="small" tone="accent" style={{ fontFamily: fonts.semibold }}>
            {action}
          </Text>
        </Press>
      ) : null}
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return <View style={[{ height: 1, backgroundColor: colors.line }, style]} />;
}

export function Card({ children, style, onPress, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; padded?: boolean }) {
  const { colors } = useTheme();
  const s = [{ backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.line, padding: padded ? spacing.base : 0 }, style];
  if (onPress)
    return (
      <Press onPress={onPress} style={s}>
        {children}
      </Press>
    );
  return <View style={s}>{children}</View>;
}

/** Staggered entrance; disabled when the system asks for reduced motion. */
export function Stagger({ children, i = 0, style }: { children: ReactNode; i?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View style={style} entering={FadeInDown.duration(400).delay(Math.min(i, 8) * 45).reduceMotion(ReduceMotion.System)}>
      {children}
    </Animated.View>
  );
}

export function Skeleton({ width = '100%', height = 14, rounded = radius.sm, style }: { width?: DimensionValue; height?: DimensionValue; rounded?: number; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const opacity = useSharedValue(0.5);
  useEffect(() => {
    if (!reduced) opacity.value = withRepeat(withTiming(1, { duration: 800 }), -1, true);
  }, [opacity, reduced]);
  const a = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View accessibilityElementsHidden style={[{ width, height, borderRadius: rounded, backgroundColor: colors.surface2 }, a, style]} />;
}

export function EmptyState({ icon, title, body, action, onAction }: { icon?: ReactNode; title: string; body?: string; action?: string; onAction?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: spacing.xxxl, paddingHorizontal: spacing.xl, gap: spacing.sm }}>
      {/* The theme's empty-state illustration; an icon, when given, sits on it. */}
      <ThemeEmpty size={140} />
      {icon ? (
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs }}>{icon}</View>
      ) : null}
      <Text variant="title" align="center">
        {title}
      </Text>
      {body ? (
        <Text variant="callout" tone="muted" align="center" style={{ maxWidth: 300 }}>
          {body}
        </Text>
      ) : null}
      {action ? (
        <Btn size="md" onPress={onAction} style={{ marginTop: spacing.sm, alignSelf: 'center' }}>
          {action}
        </Btn>
      ) : null}
    </View>
  );
}

/** Error screen. `code` (the backend error code) is shown small, so a reader can report it. */
export function ErrorState({ message, code, onRetry }: { message?: string; code?: string; onRetry?: () => void }) {
  return (
    <View>
      <EmptyState title="Something went wrong" body={message ?? 'Please check your connection and try again.'} action={onRetry ? 'Try again' : undefined} onAction={onRetry} />
      {code ? (
        <Text variant="caption" tone="faint" align="center" selectable style={{ marginTop: -spacing.xl }}>
          Error code: {code}
        </Text>
      ) : null}
    </View>
  );
}

/** Rounded inset row group, like the prototype's settings groups. */
export function Group({ title, children }: { title?: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ marginTop: spacing.xl, paddingHorizontal: spacing.lg }}>
      {title ? (
        // The Grimore heading: a small gilt diamond, the title, and a fine gold rule.
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm, paddingHorizontal: spacing.xs }}>
          <View style={{ width: 6, height: 6, backgroundColor: colors.gold, transform: [{ rotate: '45deg' }] }} />
          <Text variant="micro" style={{ textTransform: 'uppercase', letterSpacing: 1.2, color: colors.gold }}>
            {title}
          </Text>
          <View style={{ flex: 1, height: 1, backgroundColor: colors.goldSoft }} />
        </View>
      ) : null}
      <View style={{ backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.goldSoft, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}

export function Row({
  icon,
  label,
  value,
  onPress,
  danger,
  right,
  last,
}: {
  icon?: ReactNode;
  label: string;
  value?: ReactNode;
  onPress?: () => void;
  danger?: boolean;
  right?: ReactNode;
  last?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Press
      onPress={onPress}
      disabled={!onPress && !right}
      accessibilityRole={onPress ? 'button' : undefined}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 52, paddingHorizontal: spacing.base, borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.line }}
    >
      {icon}
      <Text variant="body" tone={danger ? 'danger' : 'ink'} style={{ flex: 1 }}>
        {label}
      </Text>
      {typeof value === 'string' ? (
        <Text variant="callout" tone="muted">
          {value}
        </Text>
      ) : (
        value
      )}
      {right}
    </Press>
  );
}
