import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Stars, Text } from '@/components/ui';
import { listBookSessions, progressOf, type LibraryEntry } from '@/services/library';
import { radius, spacing, useTheme } from '@/theme';
import { daysTaken } from '@/utils/book-calendar';
import { utcDateKey } from '@/utils/dates';

const fmt = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

type Step = { key: string; title: string; detail?: string; strong?: boolean };

/**
 * When you read this book: started, the days you logged pages, and finished
 * (with how long it took) or where you are now. Shown on the book page,
 * wherever the book was opened from.
 */
export function ReadingTimeline({ entry }: { entry: LibraryEntry }) {
  const { colors, fonts } = useTheme();
  const [today] = useState(() => utcDateKey());
  const sessions = useQuery({ queryKey: ['book-sessions', entry.id], queryFn: () => listBookSessions(entry.id) });
  const days = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of sessions.data ?? []) m.set(s.day, (m.get(s.day) ?? 0) + s.pages);
    return [...m.entries()].filter(([, p]) => p > 0);
  }, [sessions.data]);
  if (!entry.started_on && !entry.finished_on) return null;

  const dated = { id: entry.book.id, title: entry.book.title, cover: null, start: entry.started_on, finish: entry.finished_on, reading: entry.status === 'reading' };
  const n = daysTaken(dated, today);
  const done = entry.status === 'read' && !!entry.finished_on;
  const steps: Step[] = [];
  if (entry.started_on) steps.push({ key: 'start', title: 'Started', detail: fmt(entry.started_on) });
  for (const [d, p] of days.slice(-6)) if (d !== entry.started_on && d !== entry.finished_on) steps.push({ key: d, title: `${p} pages`, detail: fmt(d) });
  if (done) steps.push({ key: 'end', title: 'Finished', detail: `${fmt(entry.finished_on!)}${n && entry.started_on ? ` · ${n} ${n === 1 ? 'day' : 'days'}` : ''}`, strong: true });
  else if (entry.status === 'reading') steps.push({ key: 'now', title: 'Reading now', detail: `${progressOf(entry).label}${n ? ` · day ${n}` : ''}`, strong: true });
  else if (entry.status === 'dnf') steps.push({ key: 'dnf', title: 'Did not finish', strong: true });
  else if (entry.status === 'on_hold') steps.push({ key: 'hold', title: 'On hold', strong: true });

  return (
    <View testID="reading-timeline" style={{ marginTop: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.base, gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Text style={{ flex: 1, fontFamily: fonts.display, fontSize: 20, lineHeight: 24 }}>Your reading</Text>
        {entry.rating ? <Stars value={entry.rating} size={14} /> : null}
      </View>
      {entry.started_on && entry.finished_on ? (
        <Text variant="callout" style={{ fontFamily: fonts.semibold }}>
          {fmt(entry.started_on)} ~ {fmt(entry.finished_on)}
        </Text>
      ) : null}
      <View>
        {steps.map((st, i) => (
          <View key={st.key} style={{ flexDirection: 'row', gap: spacing.md }}>
            <View style={{ width: 14, alignItems: 'center' }}>
              <View style={{ width: st.strong ? 14 : 10, height: st.strong ? 14 : 10, borderRadius: 7, marginTop: st.strong ? 3 : 5, backgroundColor: st.strong || i === 0 ? colors.accent : colors.surface3, borderWidth: st.strong ? 3 : 0, borderColor: colors.accentSoft }} />
              {i < steps.length - 1 ? <View style={{ flex: 1, width: 2, backgroundColor: colors.line, marginVertical: 2 }} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: i < steps.length - 1 ? spacing.md : 0 }}>
              <Text variant={st.strong ? 'bodyStrong' : 'body'}>{st.title}</Text>
              {st.detail ? (
                <Text variant="caption" tone="muted">
                  {st.detail}
                </Text>
              ) : null}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
