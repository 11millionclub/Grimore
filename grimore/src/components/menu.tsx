import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Press, Text } from '@/components/ui';
import { radius, spacing, useTheme } from '@/theme';

export type MenuItem = { label: string; destructive?: boolean; onPress: () => void };

/** A short list of actions from the bottom. Used instead of Alert, which does nothing on the web. */
export function Menu({ visible, title, items, onClose }: { visible: boolean; title: string; items: MenuItem[]; onClose: () => void }) {
  const { colors, fonts } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close menu" onPress={onClose} style={{ flex: 1, backgroundColor: colors.scrim }} />
      <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, width: '100%', maxWidth: 560, alignSelf: 'center', padding: spacing.lg, paddingBottom: insets.bottom + spacing.lg, gap: spacing.sm }}>
        <Text variant="h2" accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
        {[...items, { label: 'Cancel', onPress: () => undefined } as MenuItem].map((i) => (
          <Press
            key={i.label}
            accessibilityRole="button"
            onPress={() => {
              onClose();
              i.onPress();
            }}
            style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.base, borderRadius: radius.tile, backgroundColor: colors.surface2 }}
          >
            <Text variant="callout" color={i.destructive ? colors.danger : colors.ink} style={{ fontFamily: fonts.medium }}>
              {i.label}
            </Text>
          </Press>
        ))}
      </View>
    </Modal>
  );
}
