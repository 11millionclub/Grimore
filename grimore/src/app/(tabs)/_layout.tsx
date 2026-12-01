import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/components/tab-bar';
import { useTheme } from '@/theme';

export const unstable_settings = { initialRouteName: 'index' };

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}>
      {/* Five destinations (design spec, section 1): Explore, Add, the Grimoire hub in the centre, Houses, Play. */}
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="log" />
      <Tabs.Screen name="index" />
      <Tabs.Screen name="houses" />
      <Tabs.Screen name="play" />
      {/* Not in the bar: the full-screen bookshelf (opened from the hub) and the old Me link. */}
      <Tabs.Screen name="grimore" />
      <Tabs.Screen name="me" />
    </Tabs>
  );
}
