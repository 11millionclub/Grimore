import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CaretLeftIcon, CaretRightIcon } from '@/components/icons';
import { ThemeCorners } from '@/components/theme-decor';
import { Cover, EmptyState, IconBtn, Press, Skeleton, Stars, Text } from '@/components/ui';
import { listDatedBooks } from '@/services/library';
import { radius, spacing, useTheme } from '@/theme';
import { bookOfDay, booksInRange, booksOfDay, daysTaken, monthGrid, type DatedBook } from '@/utils/book-calendar';
import { utcDateKey } from '@/utils/dates';

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const short = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });
const range = (b: DatedBook) => (b.start && b.finish ? `${short(b.start)} ~ ${short(b.finish)}` : b.start ? `Since ${short(b.start)}` : b.finish ? `Finished ${short(b.finish)}` : '');

/**
 * The book calendar. Every day a book was open shows its cover, so a reading
 * reads as a run of covers across the week; the day you finished it shows a
 * smaller cover with your stars. Tap a day to pick one of its books, which
 * opens the book page (with its reading timeline). The card takes the
 * theme's surface, lines, accent and corner ornaments.
 */
export function BookCalendar({ userId }: { userId: string }) {
  const { colors, fonts } = useTheme();
  const [today] = useState(() => utcDateKey());
  const [ym, setYm] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }));
  const [day, setDay] = useState<string | null>(null);
  const [w, setW] = useState(0);
  const q = useQuery({ queryKey: ['dated-books', userId], queryFn: () => listDatedBooks(userId) });

  const cells = useMemo(() => monthGrid(ym.y, ym.m), [ym]);
  const days = cells.filter((c): c is string => !!c);
  const first = days[0];
  const last = days[days.length - 1];
  const month = useMemo(() => booksInRange(q.data ?? [], first, last, today), [q.data, first, last, today]);
  const finished = month.filter((b) => b.finish && b.finish >= first && b.finish <= last);
  const started = month.filter((b) => b.start && b.start >= first && b.start <= last).length;

  const move = (n: number) => setYm(({ y, m }) => ({ y: m + n < 0 ? y - 1 : m + n > 11 ? y + 1 : y, m: (m + n + 12) % 12 }));
  const isLatest = `${ym.y}-${String(ym.m + 1).padStart(2, '0')}` >= today.slice(0, 7);
  const cell = w ? Math.floor(w / 7) : 0;
  const coverH = Math.round((cell - 1) * 1.5);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const picked = day ? booksOfDay(month, day, today) : [];

  return (
    <View testID="book-calendar" style={{ paddingHorizontal: spacing.lg, gap: spacing.lg }}>
      <View style={{ borderRadius: radius.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, paddingTop: spacing.base, paddingBottom: spacing.sm, overflow: 'hidden' }}>
        <ThemeCorners size={22} />
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.base, marginBottom: spacing.xs }}>
          <View style={{ flex: 1 }}>
            <Text testID="calendar-title" style={{ fontFamily: fonts.display, fontSize: 28, lineHeight: 33 }} numberOfLines={1}>
              {new Date(Date.UTC(ym.y, ym.m, 15)).toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' })}
            </Text>
            <Text variant="caption" tone="muted">
              {finished.length} finished · {started} started
            </Text>
          </View>
          <IconBtn label="Previous month" size={40} onPress={() => move(-1)}>
            <CaretLeftIcon size={20} weight="bold" color={colors.ink} />
          </IconBtn>
          <IconBtn label="Next month" size={40} onPress={() => !isLatest && move(1)} style={{ opacity: isLatest ? 0.3 : 1 }}>
            <CaretRightIcon size={20} weight="bold" color={colors.ink} />
          </IconBtn>
        </View>

        <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ marginHorizontal: spacing.sm }}>
          <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.line, paddingVertical: 6 }}>
            {WEEK.map((d, i) => (
              <Text key={d} variant="caption" align="center" style={{ width: cell, fontFamily: fonts.semibold }} color={i === 6 ? colors.accent : colors.muted}>
                {cell && cell < 44 ? d.slice(0, 1) : d}
              </Text>
            ))}
          </View>
          {!cell ? <Skeleton height={360} /> : null}
          {cell
            ? weeks.map((week, wi) => (
                <View key={wi} style={{ flexDirection: 'row', borderBottomWidth: wi < weeks.length - 1 ? 1 : 0, borderColor: colors.line }}>
                  {week.map((d, di) => {
                    if (!d) return <View key={`e${di}`} style={{ width: cell, height: coverH + 24 }} />;
                    const b = bookOfDay(month, d, today);
                    const end = !!b && b.finish === d;
                    const count = booksOfDay(month, d, today).length;
                    const isToday = d === today;
                    return (
                      <Press
                        key={d}
                        testID={`cal-${d}`}
                        accessibilityLabel={`${short(d)}: ${b ? `${end ? 'finished' : 'reading'} ${b.title}${count > 1 ? ` and ${count - 1} more` : ''}` : 'no books'}`}
                        onPress={() => (count ? setDay(d) : undefined)}
                        style={{ width: cell, height: coverH + 24, alignItems: 'center' }}
                      >
                        <View style={{ height: 22, justifyContent: 'center' }}>
                          <View style={{ minWidth: 22, height: 20, borderRadius: 10, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: isToday ? colors.accent : 'transparent' }}>
                            <Text variant="small" style={{ fontFamily: fonts.medium }} color={isToday ? colors.onAccent : di === 6 ? colors.accent : colors.ink}>
                              {Number(d.slice(8))}
                            </Text>
                          </View>
                        </View>
                        {b ? (
                          end ? (
                            // The finish day: a smaller cover and your stars.
                            <View style={{ alignItems: 'center', gap: 2 }}>
                              <Cover uri={b.cover} title={b.title} width={Math.round(cell * 0.66)} shadow={false} />
                              {b.rating ? <Stars value={b.rating} size={Math.max(5, Math.floor(cell / 12))} /> : null}
                            </View>
                          ) : (
                            <Cover uri={b.cover} title={b.title} width={cell - 1} shadow={false} />
                          )
                        ) : null}
                        {count > 1 ? (
                          <View style={{ position: 'absolute', top: 24, right: 2, borderRadius: 8, backgroundColor: colors.accent, paddingHorizontal: 4 }}>
                            <Text variant="micro" color={colors.onAccent}>
                              {count}
                            </Text>
                          </View>
                        ) : null}
                      </Press>
                    );
                  })}
                </View>
              ))
            : null}
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        <Text variant="small" tone="muted" style={{ fontFamily: fonts.semibold }}>
          This month
        </Text>
        {q.isLoading ? <Skeleton height={64} /> : null}
        {q.isSuccess && !month.length ? <EmptyState title="No books this month" body="Books appear here once they have a start or finish date." /> : null}
        {month.map((b) => (
          <CalendarRow key={b.id} b={b} today={today} />
        ))}
      </View>

      <DaySheet day={day} books={picked} onClose={() => setDay(null)} />
    </View>
  );
}

/** "Select a book": the books of a day, each opening its book page. */
function DaySheet({ day, books, onClose }: { day: string | null; books: DatedBook[]; onClose: () => void }) {
  const { colors, fonts } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={!!day} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: colors.scrim, justifyContent: 'flex-end' }}>
        <Pressable testID="calendar-day-sheet" onPress={() => {}} style={{ backgroundColor: colors.bg, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card, paddingTop: spacing.lg, paddingBottom: insets.bottom + spacing.lg, maxHeight: '70%', maxWidth: 560, width: '100%', alignSelf: 'center' }}>
          <Text align="center" style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 27 }}>
            Select a book
          </Text>
          {day ? (
            <Text variant="caption" tone="muted" align="center">
              {short(day)}
            </Text>
          ) : null}
          <View style={{ height: 1, backgroundColor: colors.line, marginTop: spacing.md }} />
          <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg }}>
            {books.map((b, i) => (
              <Press
                key={b.id}
                onPress={() => {
                  onClose();
                  router.push({ pathname: '/book/[id]', params: { id: b.id } });
                }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.base, paddingVertical: spacing.md, borderBottomWidth: i < books.length - 1 ? 1 : 0, borderColor: colors.line }}
              >
                <Cover uri={b.cover} title={b.title} width={56} />
                <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                  <Text variant="bodyStrong" numberOfLines={2}>
                    {b.title}
                  </Text>
                  {b.rating ? <Stars value={b.rating} size={16} /> : null}
                  <Text variant="small" tone="muted">
                    {range(b)}
                  </Text>
                </View>
              </Press>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function CalendarRow({ b, today }: { b: DatedBook; today: string }) {
  const { colors } = useTheme();
  const n = daysTaken(b, today);
  const took = n === null ? '' : b.finish ? (b.start ? `${n} ${n === 1 ? 'day' : 'days'}` : '') : b.reading ? `reading for ${n} ${n === 1 ? 'day' : 'days'}` : '';
  return (
    <Press onPress={() => router.push({ pathname: '/book/[id]', params: { id: b.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.sm, paddingRight: spacing.base }}>
      <Cover uri={b.cover} title={b.title} width={40} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {b.title}
        </Text>
        {b.rating ? <Stars value={b.rating} size={11} /> : null}
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {range(b)}
        </Text>
      </View>
      {took ? (
        <View style={{ borderRadius: radius.full, backgroundColor: b.finish ? colors.accentSoft : colors.surface2, paddingHorizontal: 10, paddingVertical: 4 }}>
          <Text variant="caption" tone={b.finish ? 'accent' : 'muted'}>
            {took}
          </Text>
        </View>
      ) : null}
    </Press>
  );
}
