import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { FireIcon, MinusIcon, PlusIcon, TrashIcon } from '@/components/icons';
import { Btn, Cover, EmptyState, IconBtn, Press, Screen, Text, toast } from '@/components/ui';
import { useMyId, useShelf, useStreak } from '@/hooks/queries';
import { toAppError } from '@/lib/errors';
import { refreshLibrary } from '@/lib/query-client';
import { addPastReading, deleteSession, listSessionsSince, MAX_BACKFILL_DAYS, type LoggedSession } from '@/services/library';
import { radius, spacing, useTheme } from '@/theme';
import { addDays, utcDateKey } from '@/utils/dates';

const SHOWN_DAYS = 14;

const dayLabel = (key: string, today: string) => {
  if (key === today) return 'Today';
  if (key === addDays(today, -1)) return 'Yesterday';
  return new Date(`${key}T12:00:00Z`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });
};

/**
 * Your reading log for the last two weeks, the days your streak is made of.
 * Forgot to log a day? Add the pages to it (up to a week back) and the streak
 * counts it. A session can also be removed.
 */
export default function ReadingLog() {
  const { colors, fonts } = useTheme();
  const me = useMyId()!;
  const qc = useQueryClient();
  const [today] = useState(() => utcDateKey());
  const since = addDays(today, -(SHOWN_DAYS - 1));
  const streak = useStreak();
  const log = useQuery({ queryKey: ['reading-log', me, since], queryFn: () => listSessionsSince(me, since) });
  const reading = useShelf(me, 'reading');
  const finished = useShelf(me, 'read');
  const books = useMemo(() => [...(reading.data ?? []), ...(finished.data ?? []).slice(0, 8)], [reading.data, finished.data]);
  const [open, setOpen] = useState<string | null>(null);
  const [book, setBook] = useState<string | null>(null);
  const [pages, setPages] = useState(20);

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['reading-log'] });
    void qc.invalidateQueries({ queryKey: ['streak'] });
    void qc.invalidateQueries({ queryKey: ['stats'] });
    void refreshLibrary(qc);
  };
  const add = useMutation({
    mutationFn: (day: string) => addPastReading(me, book ?? books[0]!.id, day, pages),
    onSuccess: () => {
      setOpen(null);
      refresh();
      toast('Added to your reading log');
    },
    onError: (e) => toast(toAppError(e).message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteSession(id),
    onSuccess: () => {
      refresh();
      toast('Removed from your reading log');
    },
    onError: (e) => toast(toAppError(e).message),
  });

  const byDay = useMemo(() => {
    const m = new Map<string, LoggedSession[]>();
    for (const s of log.data ?? []) m.set(s.day, [...(m.get(s.day) ?? []), s]);
    return m;
  }, [log.data]);
  const days = Array.from({ length: SHOWN_DAYS }, (_, i) => addDays(today, -i));

  return (
    <Screen title="Reading log" back refreshing={log.isRefetching} onRefresh={() => log.refetch()}>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.base }}>
          <FireIcon size={28} weight="fill" color={colors.accent} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.bold, fontSize: 22, lineHeight: 26 }}>
              {streak.data?.current ?? 0} {streak.data?.current === 1 ? 'day' : 'days'} in a row
            </Text>
            <Text variant="caption" tone="muted">
              Longest: {streak.data?.longest ?? 0} · forgot a day? Add it below (up to {MAX_BACKFILL_DAYS} days back).
            </Text>
          </View>
        </View>

        {!books.length && reading.isSuccess && finished.isSuccess ? <EmptyState title="No books to log yet" body="Start a book and your reading days appear here." /> : null}

        {days.map((day, i) => {
          const list = byDay.get(day) ?? [];
          const total = list.reduce((n, s) => n + s.pages, 0);
          const canAdd = i > 0 && i <= MAX_BACKFILL_DAYS && books.length > 0;
          const editing = open === day;
          return (
            <View key={day} testID={`log-day-${day}`} style={{ backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.md, gap: spacing.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: total > 0 ? colors.accent : colors.surface3 }} />
                <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>
                  {dayLabel(day, today)}
                </Text>
                <Text variant="small" tone={total > 0 ? 'ink' : 'faint'}>
                  {total > 0 ? `${total} ${total === 1 ? 'page' : 'pages'}` : 'No reading'}
                </Text>
              </View>
              {list.map((s) => (
                <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: 18 }}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text variant="small" tone="muted" numberOfLines={1}>
                      {s.book.title}
                      {s.pages ? ` · ${s.pages} p.` : ''}
                      {s.note === 'Added later' ? ' · added later' : ''}
                    </Text>
                    {s.note && s.note !== 'Added later' ? (
                      <Text variant="caption" tone="faint" numberOfLines={3}>
                        {s.note}
                      </Text>
                    ) : null}
                  </View>
                  {i <= MAX_BACKFILL_DAYS ? (
                    <IconBtn label={s.pages ? `Remove ${s.pages} pages of ${s.book.title}` : `Remove your note on ${s.book.title}`} size={32} onPress={() => remove.mutate(s.id)}>
                      <TrashIcon size={15} color={colors.muted} />
                    </IconBtn>
                  ) : null}
                </View>
              ))}
              {canAdd && !editing ? (
                <Press
                  accessibilityRole="button"
                  onPress={() => {
                    setOpen(day);
                    setBook(books[0]?.id ?? null);
                  }}
                  style={{ alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center', paddingLeft: 18 }}
                >
                  <Text variant="small" tone="accent" style={{ fontFamily: fonts.semibold }}>
                    + Add reading
                  </Text>
                </Press>
              ) : null}
              {editing ? (
                <View style={{ gap: spacing.md, paddingTop: spacing.xs }}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
                    {books.map((e) => {
                      const on = (book ?? books[0]?.id) === e.id;
                      return (
                        <Press key={e.id} accessibilityLabel={e.book.title} accessibilityState={{ selected: on }} onPress={() => setBook(e.id)} style={{ borderRadius: 6, borderWidth: 2, borderColor: on ? colors.accent : 'transparent', padding: 2, opacity: on ? 1 : 0.7 }}>
                          <Cover uri={e.book.cover_url} title={e.book.title} width={44} />
                        </Press>
                      );
                    })}
                  </ScrollView>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                    <IconBtn label="Fewer pages" filled onPress={() => setPages((p) => Math.max(1, p - 5))}>
                      <MinusIcon size={16} weight="bold" color={colors.ink} />
                    </IconBtn>
                    <Text style={{ fontFamily: fonts.bold, fontSize: 20, minWidth: 90, textAlign: 'center' }}>{pages} pages</Text>
                    <IconBtn label="More pages" filled onPress={() => setPages((p) => Math.min(2000, p + 5))}>
                      <PlusIcon size={16} weight="bold" color={colors.ink} />
                    </IconBtn>
                  </View>
                  <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                    <Btn variant="ghost" size="sm" onPress={() => setOpen(null)}>
                      Cancel
                    </Btn>
                    <Btn size="sm" loading={add.isPending} onPress={() => add.mutate(day)} style={{ flex: 1 }}>
                      Save
                    </Btn>
                  </View>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </Screen>
  );
}
