import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { CaretLeftIcon, CaretRightIcon } from '@/components/icons';
import { ThemeCorners } from '@/components/theme-decor';
import { Cover, EmptyState, IconBtn, Press, Skeleton, Text } from '@/components/ui';
import { listDatedBooks } from '@/services/library';
import { radius, spacing, useTheme } from '@/theme';
import { booksInRange, dayMarks, daysTaken, monthGrid, spanOf, type DatedBook } from '@/utils/book-calendar';
import { utcDateKey } from '@/utils/dates';

const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const short = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });

/**
 * The book calendar: a month grid with the cover of each book on the day you
 * finished it, a soft band over the days a book was open and a dot where one
 * started; below it, the month's books with their dates and how long they
 * took. Tap a day to see only the books open on it. The card takes the active
 * theme's surface, border and corner ornaments.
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
  const marks = useMemo(() => dayMarks(month, days, today), [month, days, today]);
  const shown = day ? month.filter((b) => {
    const s = spanOf(b, today)!;
    return day >= s[0] && day <= s[1];
  }) : month;
  const finished = month.filter((b) => b.finish && b.finish >= first && b.finish <= last).length;
  const started = month.filter((b) => b.start && b.start >= first && b.start <= last).length;

  const move = (n: number) => {
    setDay(null);
    setYm(({ y, m }) => ({ y: m + n < 0 ? y - 1 : m + n > 11 ? y + 1 : y, m: (m + n + 12) % 12 }));
  };
  const cell = w ? Math.floor((w - 2 * spacing.md) / 7) : 0;
  const title = new Date(Date.UTC(ym.y, ym.m, 15)).toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const isFuture = `${ym.y}-${String(ym.m + 1).padStart(2, '0')}` >= today.slice(0, 7);

  return (
    <View testID="book-calendar" style={{ paddingHorizontal: spacing.lg, gap: spacing.lg }}>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ borderRadius: radius.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, padding: spacing.md, paddingTop: spacing.base, overflow: 'hidden' }}>
        <ThemeCorners size={22} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm }}>
          <IconBtn label="Previous month" size={36} onPress={() => move(-1)}>
            <CaretLeftIcon size={18} weight="bold" color={colors.ink} />
          </IconBtn>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 27 }} numberOfLines={1} testID="calendar-title">
              {title}
            </Text>
            <Text variant="caption" tone="muted">
              {finished} finished · {started} started
            </Text>
          </View>
          <IconBtn label="Next month" size={36} onPress={() => !isFuture && move(1)} style={{ opacity: isFuture ? 0.3 : 1 }}>
            <CaretRightIcon size={18} weight="bold" color={colors.ink} />
          </IconBtn>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {WEEK.map((d, i) => (
            <Text key={i} variant="micro" tone="faint" align="center" style={{ width: cell }}>
              {d}
            </Text>
          ))}
        </View>
        {cell ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
            {cells.map((d, i) => {
              if (!d) return <View key={`e${i}`} style={{ width: cell, height: cell * 1.25 }} />;
              const mk = marks.get(d)!;
              const cover = mk.finished[0];
              const sel = d === day;
              const isToday = d === today;
              return (
                <Press
                  key={d}
                  testID={`cal-${d}`}
                  accessibilityLabel={`${short(d)}: ${mk.finished.length ? `finished ${mk.finished.map((b) => b.title).join(', ')}` : mk.open ? `${mk.open} book${mk.open > 1 ? 's' : ''} open` : 'no books'}`}
                  accessibilityState={{ selected: sel }}
                  onPress={() => setDay(sel ? null : d)}
                  style={{ width: cell, height: cell * 1.25, padding: 2 }}
                >
                  <View style={{ flex: 1, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: mk.open ? colors.accentSoft : 'transparent', borderWidth: sel || isToday ? 2 : 0, borderColor: sel ? colors.accent : colors.gold, overflow: 'hidden' }}>
                    {cover ? <Cover uri={cover.cover} title={cover.title} width={Math.round(cell * 0.72)} /> : null}
                    <Text variant="micro" style={{ position: 'absolute', top: 2, left: 4, fontFamily: fonts.semibold, color: cover ? '#fff' : mk.open ? colors.accent : colors.muted, textShadowColor: cover ? 'rgba(0,0,0,0.7)' : 'transparent', textShadowRadius: cover ? 3 : 0 }}>
                      {Number(d.slice(8))}
                    </Text>
                    {mk.finished.length > 1 ? (
                      <View style={{ position: 'absolute', right: 2, bottom: 2, borderRadius: 8, backgroundColor: colors.accent, paddingHorizontal: 4 }}>
                        <Text variant="micro" color={colors.onAccent}>
                          +{mk.finished.length - 1}
                        </Text>
                      </View>
                    ) : null}
                    {!cover && mk.started.length ? <View style={{ position: 'absolute', bottom: 5, width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent }} /> : null}
                  </View>
                </Press>
              );
            })}
          </View>
        ) : (
          <Skeleton height={280} />
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.sm, justifyContent: 'center' }}>
          <Legend swatch={<View style={{ width: 14, height: 10, borderRadius: 3, backgroundColor: colors.accentSoft }} />} label="Reading" />
          <Legend swatch={<View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent }} />} label="Started" />
          <Legend swatch={<View style={{ width: 8, height: 11, borderRadius: 2, backgroundColor: colors.gold }} />} label="Finished" />
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        <Text variant="small" tone="muted" style={{ fontFamily: fonts.semibold }}>
          {day ? `Open on ${short(day)}` : 'This month'}
        </Text>
        {q.isLoading ? <Skeleton height={64} /> : null}
        {q.isSuccess && !shown.length ? <EmptyState title={day ? 'No book open that day' : 'No books this month'} body="Books appear here once they have a start or finish date." /> : null}
        {shown.map((b) => (
          <CalendarRow key={b.id} b={b} today={today} />
        ))}
      </View>
    </View>
  );
}

function Legend({ swatch, label }: { swatch: React.ReactNode; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      {swatch}
      <Text variant="caption" tone="muted">
        {label}
      </Text>
    </View>
  );
}

function CalendarRow({ b, today }: { b: DatedBook; today: string }) {
  const { colors } = useTheme();
  const n = daysTaken(b, today);
  const dates = b.start && b.finish ? `${short(b.start)} → ${short(b.finish)}` : b.start ? `Started ${short(b.start)}` : b.finish ? `Finished ${short(b.finish)}` : '';
  const took = n === null ? '' : b.finish ? (b.start ? `${n} ${n === 1 ? 'day' : 'days'}` : '') : b.reading ? `reading for ${n} ${n === 1 ? 'day' : 'days'}` : '';
  return (
    <Press onPress={() => router.push({ pathname: '/book/[id]', params: { id: b.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.sm, paddingRight: spacing.base }}>
      <Cover uri={b.cover} title={b.title} width={40} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {b.title}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {dates}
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
