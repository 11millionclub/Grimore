import * as Haptics from 'expo-haptics';
import { router, usePathname } from 'expo-router';
import type { ComponentType } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BookOpenIcon, BooksIcon, CompassIcon, PuzzlePieceIcon, ShieldIcon, type IconProps } from '@/components/icons';
import { Press, Text } from '@/components/ui';
import { layout, spacing, useTheme } from '@/theme';

type Item = { key: string; label: string; href: '/explore' | '/add' | '/' | '/houses' | '/play'; Icon: ComponentType<IconProps>; match: (p: string) => boolean };

/** Five destinations, always in this order (V2 spec, section 2). */
const ITEMS: Item[] = [
  { key: 'explore', label: 'Explore', href: '/explore', Icon: CompassIcon, match: (p) => p.startsWith('/explore') || p === '/discover' || p === '/search' },
  // A row of books with the last one leaning: the add flow.
  { key: 'add', label: 'Add', href: '/add', Icon: BooksIcon, match: (p) => p === '/add' || p === '/log' || p === '/import' },
  // The Grimoire hub: an open book in the central seal, no label. The bookshelf and Customize belong to it.
  { key: 'grimoire', label: 'Grimoire', href: '/', Icon: BookOpenIcon, match: (p) => p === '/' || p === '/me' || p === '/grimore' || p.startsWith('/corner') || p === '/app-theme' },
  { key: 'houses', label: 'Houses', href: '/houses', Icon: ShieldIcon, match: (p) => p.startsWith('/houses') || p.startsWith('/house') || p.startsWith('/common-room') || p.startsWith('/cup-active') },
  { key: 'play', label: 'Play', href: '/play', Icon: PuzzlePieceIcon, match: (p) => p.startsWith('/play') || p === '/points' || p === '/leaderboard' },
];

/** Routes that take the whole screen on purpose (camera, a running game, the story). */
const HIDDEN = [/^\/scan/, /^\/game\//, /^\/wrapped/];
export const tabBarHidden = (path: string) => HIDDEN.some((r) => r.test(path));

const SEAL = 52;

/**
 * The bottom bar, shown on every screen (V2 spec, section 2): it is drawn once
 * at the root, above whatever screen is open, including Add. One silhouette,
 * order, icon set and label placement in every theme; a theme only recolours it.
 */
export function TabBar() {
  const insets = useSafeAreaInsets();
  const { bar, fonts } = useTheme();
  const path = usePathname();
  if (tabBarHidden(path)) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom, spacing.md), paddingHorizontal: spacing.md }}>
      <View
        accessibilityRole="tablist"
        testID="tab-bar"
        style={{
          height: layout.tabBarHeight,
          maxWidth: 520,
          width: '100%',
          alignSelf: 'center',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-around',
          paddingHorizontal: spacing.xs,
          backgroundColor: bar.bg,
          borderRadius: layout.tabBarHeight / 2,
          borderWidth: 1.5,
          borderColor: bar.edge,
          shadowColor: '#000',
          shadowOpacity: 0.35,
          shadowRadius: 22,
          shadowOffset: { width: 0, height: 8 },
          elevation: 14,
        }}
      >
        {ITEMS.map((item) => {
          const focused = item.match(path);
          const tap = () => {
            if (Platform.OS !== 'web') void Haptics.selectionAsync();
            if (!focused || path !== item.href) router.navigate(item.href);
          };
          if (item.key === 'grimoire')
            return (
              <Press key={item.key} onPress={tap} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel="Grimoire" hitSlop={8} style={{ width: 58, alignItems: 'center' }}>
                <View
                  style={{
                    width: SEAL,
                    height: SEAL,
                    borderRadius: SEAL / 2,
                    backgroundColor: bar.seal,
                    borderWidth: 2,
                    borderColor: bar.sealEdge,
                    alignItems: 'center',
                    justifyContent: 'center',
                    shadowColor: bar.sealEdge,
                    shadowOpacity: 0.35,
                    shadowRadius: 10,
                    shadowOffset: { width: 0, height: 4 },
                    elevation: 6,
                  }}
                >
                  <View style={{ position: 'absolute', top: 3, left: 3, right: 3, bottom: 3, borderRadius: SEAL / 2, borderWidth: 1, borderColor: bar.sealIcon, opacity: 0.55 }} />
                  <BookOpenIcon size={25} weight={focused ? 'fill' : 'regular'} color={bar.sealIcon} />
                </View>
              </Press>
            );
          const { Icon } = item;
          return (
            <Pressable
              key={item.key}
              onPress={tap}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={item.label}
              style={{ flex: 1, maxWidth: 64, height: layout.tabBarHeight - 8, alignItems: 'center', justifyContent: 'center', gap: 2 }}
            >
              <Icon size={23} weight={focused ? 'fill' : 'regular'} color={focused ? bar.active : bar.idle} />
              <Text style={{ fontFamily: focused ? fonts.semibold : fonts.medium, fontSize: 10, lineHeight: 13 }} numberOfLines={1} color={focused ? bar.active : bar.idle}>
                {item.label}
              </Text>
              <View style={{ position: 'absolute', bottom: 2, width: 5, height: 5, transform: [{ rotate: '45deg' }], backgroundColor: focused ? bar.dot : 'transparent' }} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
