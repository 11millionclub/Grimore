import { router } from 'expo-router';
import { useRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, Extrapolation } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CaretLeftIcon, XIcon } from '@/components/icons';
import { layout, spacing, useTheme } from '@/theme';

import { ThemeHeader } from '@/components/theme-decor';

import { IconBtn } from './button';
import { Text } from './text';

export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/**
 * Scroll container with a solid, always-visible navigation bar. The large
 * title scrolls away and the compact title fades into the bar.
 */
export function Screen({
  title,
  large = true,
  back,
  actions,
  hero,
  barTransparent = false,
  footer,
  tabs = false,
  refreshing,
  onRefresh,
  children,
  contentStyle,
  scroll = true,
  keyboard = false,
  stickToEnd = false,
}: {
  title?: string;
  large?: boolean;
  back?: boolean;
  actions?: ReactNode;
  hero?: ReactNode;
  /** Bar starts transparent over a hero image. */
  barTransparent?: boolean;
  /** Fixed bar pinned to the bottom (composer, CTA). */
  footer?: ReactNode;
  /** A tab root (no back button). Every screen leaves room for the bottom bar. */
  tabs?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  scroll?: boolean;
  keyboard?: boolean;
  /** Opens at the bottom and follows new content while you are there (chats). */
  stickToEnd?: boolean;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const y = useSharedValue(0);
  const atEnd = useSharedValue(true);
  const scroller = useRef<Animated.ScrollView>(null);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
    atEnd.value = e.contentOffset.y + e.layoutMeasurement.height >= e.contentSize.height - 80;
  });
  const barHeight = insets.top + layout.navBarHeight;
  // The bottom bar is shown on every screen, so every screen keeps clear of it.
  const tabSpace = layout.tabBarHeight + 24;
  const bottomPad = insets.bottom + (footer ? 24 : 40) + tabSpace;

  const smallTitle = useAnimatedStyle(() => {
    if (!(large || hero || barTransparent)) return { opacity: 1 };
    const range = hero ? [180, 230] : [30, 60];
    return { opacity: interpolate(y.value, range, [0, 1], Extrapolation.CLAMP) };
  });
  // Every screen that is not a tab root gets a way back.
  const showBack = back ?? !tabs;

  const body = (
    <>
      {hero ?? <View style={{ height: barHeight }} />}
      {large && title && !hero ? (
        // Each theme's own header artwork, with the page title as live text in its calm centre.
        <View style={{ paddingBottom: spacing.lg }}>
          <ThemeHeader title={title} />
        </View>
      ) : null}
      {children}
    </>
  );

  const content = scroll ? (
    <Animated.ScrollView
      ref={scroller}
      onContentSizeChange={stickToEnd ? () => atEnd.value && scroller.current?.scrollToEnd({ animated: false }) : undefined}
      onScroll={onScroll}
      scrollEventThrottle={16}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[{ paddingBottom: bottomPad }, contentStyle]}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.muted} progressViewOffset={barHeight} /> : undefined}
    >
      {body}
    </Animated.ScrollView>
  ) : (
    <View style={[{ flex: 1 }, contentStyle]}>{body}</View>
  );

  const inner = (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {content}
      {footer ? (
        <View style={{ borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.bg, paddingBottom: insets.bottom + tabSpace + spacing.sm }}>{footer}</View>
      ) : null}
      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: barHeight }}>
        <View pointerEvents="none" style={{ position: 'absolute', inset: 0, backgroundColor: colors.bg, }} />
        <View style={{ marginTop: insets.top, height: layout.navBarHeight, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.sm, gap: 4 }}>
          {showBack ? (
            <IconBtn label="Back" onPress={goBack}>
              <CaretLeftIcon size={22} weight="bold" color={colors.ink} />
            </IconBtn>
          ) : (
            <View style={{ width: 40 }} />
          )}
          <Animated.View style={[{ flex: 1 }, smallTitle]}>
            <Text variant="h2" numberOfLines={1} align="center" style={{ fontSize: 16 }}>
              {title}
            </Text>
          </Animated.View>
          <View style={{ minWidth: 40, flexDirection: 'row', justifyContent: 'flex-end', gap: 2 }}>{actions}</View>
        </View>
      </View>
    </View>
  );

  if (!keyboard) return inner;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {inner}
    </KeyboardAvoidingView>
  );
}

/** Content wrapper for routes presented as bottom sheets. */
export function Sheet({ children, title, subtitle, scroll = true }: { children: ReactNode; title?: string; subtitle?: string; scroll?: boolean }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const head = (
    <>
      <View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 4 }}>
        <View style={{ width: 36, height: 5, borderRadius: 3, backgroundColor: colors.surface3 }} />
      </View>
      <IconBtn label="Close" filled size={36} onPress={goBack} style={{ position: 'absolute', top: 14, right: spacing.lg, zIndex: 5 }}>
        <XIcon size={18} color={colors.ink} />
      </IconBtn>
      {title ? (
        <View style={{ paddingHorizontal: spacing.lg, paddingRight: spacing.lg + 44, paddingTop: spacing.sm }}>
          <Text variant="h1" accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text variant="small" tone="muted" style={{ marginTop: 4 }}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
    </>
  );
  if (!scroll)
    return (
      <View style={{ flex: 1, backgroundColor: colors.surface, paddingBottom: insets.bottom + spacing.base + layout.tabBarHeight + spacing.lg }}>
        {head}
        {children}
      </View>
    );
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.surface }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Animated.ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}>
        {head}
        {children}
      </Animated.ScrollView>
    </KeyboardAvoidingView>
  );
}
