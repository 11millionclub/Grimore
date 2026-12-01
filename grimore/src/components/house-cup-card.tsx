import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { View, useWindowDimensions } from 'react-native';

import { CaretRightIcon, CoinsIcon, TrophyIcon } from '@/components/icons';
import { HouseName } from '@/components/house-name';
import { Sigil } from '@/components/sigil';
import { Press, Text } from '@/components/ui';
import { useMyHouse } from '@/hooks/queries';
import { useTranslation } from '@/i18n';
import { track } from '@/lib/analytics';
import { getStandings } from '@/services/houses';
import { getWallet } from '@/services/points';
import { radius, spacing, useTheme } from '@/theme';
import { HOUSE_IDS, HOUSE_NAMES, themedHouse } from '@/theme/houses';

/** Compact House Cup standings on the Play tab: the games are where points come from. */
export function HouseCupCard() {
  const { colors, fonts } = useTheme();
  const { t } = useTranslation();
  const mine = useMyHouse();
  const standings = useQuery({ queryKey: ['standings'], queryFn: () => getStandings(), staleTime: 20_000, refetchInterval: 60_000 });
  const rows = standings.data?.length ? standings.data : HOUSE_IDS.map((house) => ({ house, perMember: 0 }));
  const lead = standings.data?.find((r) => r.perMember > 0);
  const narrow = useWindowDimensions().width < 360;
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={t('cup.open')}
      onPress={() => {
        track('house_cup_viewed', { from: 'play' });
        router.push('/house-cup');
      }}
      style={{ backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.gold, padding: spacing.base, gap: spacing.sm }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <TrophyIcon size={20} weight="fill" color={colors.gold} />
        <Text variant="h2" style={{ flex: 1, fontSize: 15 }} numberOfLines={1}>
          {t('cup.title')}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
          {lead ? t('cup.leading', { house: HOUSE_NAMES[lead.house] }) : ''}
        </Text>
        <CaretRightIcon size={14} color={colors.muted} />
      </View>
      {/* Four tiles in a row; on narrow phones (< 360 px) a 2 x 2 grid so every name fits. */}
      <View testID="cup-tiles" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {rows.map((r) => {
          const tk = themedHouse(r.house, colors);
          const me = r.house === mine.data?.house;
          const fg = me ? tk.onPrimary : colors.ink;
          return (
            <View
              key={r.house}
              style={[
                { alignItems: 'center', gap: 2, paddingVertical: 6, paddingHorizontal: 4, borderRadius: radius.tile, backgroundColor: me ? tk.primary : colors.surface2, minWidth: 0 },
                narrow ? { flexBasis: '46%', flexGrow: 1, flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.sm } : { flex: 1 },
              ]}
            >
              <Sigil house={r.house} size={20} color={me ? tk.onPrimary : tk.ink} label={false} />
              <Text style={{ fontFamily: fonts.bold, fontSize: 13, fontVariant: ['tabular-nums'] }} color={fg}>
                {r.perMember}
              </Text>
              <View style={narrow ? { flex: 1, minWidth: 0 } : { alignSelf: 'stretch' }}>
                <HouseName house={r.house} size={12} min={8} display={false} align={narrow ? 'left' : 'center'} color={me ? tk.onPrimary : colors.muted} />
              </View>
            </View>
          );
        })}
      </View>
    </Press>
  );
}

/** Your own spendable points, earned alongside the Cup, with a way into the rewards. */
export function PointsLink() {
  const { colors } = useTheme();
  const wallet = useQuery({ queryKey: ['wallet'], queryFn: getWallet, staleTime: 20_000 });
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={`My points: ${wallet.data?.balance ?? 0}. Open rewards`}
      onPress={() => router.push('/points')}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.line, padding: spacing.md }}
    >
      <CoinsIcon size={22} weight="fill" color={colors.gold} />
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong">{wallet.data?.balance ?? 0} points to spend</Text>
        <Text variant="caption" tone="muted">
          Trade them for shop discounts or things for My Grimore
        </Text>
      </View>
      <CaretRightIcon size={14} color={colors.muted} />
    </Press>
  );
}
