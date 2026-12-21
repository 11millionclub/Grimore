import { addDays, daysBetween } from '@/utils/dates';

/** A book with reading dates (YYYY-MM-DD). */
export type DatedBook = { id: string; title: string; cover: string | null; start: string | null; finish: string | null; reading: boolean; rating?: number | null };

/** The days of a month grid, weeks starting on Monday, padded with nulls. */
export function monthGrid(year: number, month: number): (string | null)[] {
  const first = `${year}-${String(month + 1).padStart(2, '0')}-01`;
  const lead = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 0; d < days; d++) cells.push(addDays(first, d));
  while (cells.length % 7) cells.push(null);
  return cells;
}

/** First and last day of the reading, as far as we know it (a book still open runs until today). */
export function spanOf(b: DatedBook, today: string): [string, string] | null {
  const start = b.start ?? b.finish;
  const end = b.finish ?? (b.reading ? today : b.start);
  if (!start || !end) return null;
  return start <= end ? [start, end] : [end, start];
}

/** How many days a book took, counting both ends (one day if started and finished the same day). */
export function daysTaken(b: DatedBook, today: string): number | null {
  const s = spanOf(b, today);
  return s ? daysBetween(s[0], s[1]) + 1 : null;
}

/** Books whose reading touches the month `first`..`last`, most recent first. */
export function booksInRange(books: DatedBook[], first: string, last: string, today: string): DatedBook[] {
  return books
    .filter((b) => {
      const s = spanOf(b, today);
      return !!s && s[0] <= last && s[1] >= first;
    })
    .sort((a, b) => (spanOf(b, today)![1] < spanOf(a, today)![1] ? -1 : 1));
}

/** Per day of the month: books finished, books started, and how many books were open. */
export function dayMarks(books: DatedBook[], days: string[], today: string) {
  const out = new Map<string, { finished: DatedBook[]; started: DatedBook[]; open: number }>();
  for (const d of days) out.set(d, { finished: [], started: [], open: 0 });
  for (const b of books) {
    const s = spanOf(b, today);
    if (!s) continue;
    if (b.finish && out.has(b.finish)) out.get(b.finish)!.finished.push(b);
    if (b.start && out.has(b.start)) out.get(b.start)!.started.push(b);
    for (const d of days) if (d >= s[0] && d <= s[1]) out.get(d)!.open++;
  }
  return out;
}

/** The book a day shows: one finished that day first, else the one started most recently. */
export function bookOfDay(books: DatedBook[], day: string, today: string): DatedBook | null {
  const open = books.filter((b) => {
    const s = spanOf(b, today);
    return !!s && day >= s[0] && day <= s[1];
  });
  if (!open.length) return null;
  return open.find((b) => b.finish === day) ?? [...open].sort((a, b) => (spanOf(b, today)![0] > spanOf(a, today)![0] ? 1 : -1))[0];
}

/** Every book open on a day (for the day's sheet), finished ones first. */
export function booksOfDay(books: DatedBook[], day: string, today: string): DatedBook[] {
  return books
    .filter((b) => {
      const s = spanOf(b, today);
      return !!s && day >= s[0] && day <= s[1];
    })
    .sort((a, b) => Number(b.finish === day) - Number(a.finish === day));
}
