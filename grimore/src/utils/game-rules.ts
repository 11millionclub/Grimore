/**
 * Rules for the daily-game catalogue (unit tested). The database applies the
 * same rules when it schedules a day (private.clue_candidates, 0052);
 * scripts/validate-clues.mjs uses these to audit scheduled days and clue sets.
 * Keep this file free of app imports.
 */
import { foldText } from './local-titles.ts';

export type RuleBook = { id: string; title: string; authors: string[]; genre?: string | number | null; year?: number | null; popularity?: number; curated?: boolean };

/** "The Ashen Crown (The Ember Throne, #1)" -> "the ember throne"; null when no series. */
export function seriesKey(title: string): string | null {
  const m = /\(([^()#]+?),?\s*#\s*[0-9.]+\)/.exec(title);
  return m ? foldText(m[1]) || null : null;
}

/** First two words of the title without its series part: "harry potter". */
export function titleStem(title: string): string {
  return foldText(title.replace(/\([^)]*\)/g, '')).split(' ').slice(0, 2).join(' ');
}

const shareAuthor = (a: RuleBook, b: RuleBook) => a.authors.some((x) => b.authors.map(foldText).includes(foldText(x)));
const workTitle = (t: string) => foldText(t.replace(/\([^)]*\)/g, ''));

/** Same work: same title (series part ignored) and a shared author. */
export function sameWork(a: RuleBook, b: RuleBook) {
  return a.id === b.id || (workTitle(a.title) === workTitle(b.title) && shareAuthor(a, b));
}

/** Why a book cannot be a distractor for the answer (null when it can). */
export function distractorProblem(answer: RuleBook, book: RuleBook): 'same_work' | 'same_series' | 'same_run' | 'obscure' | null {
  if (sameWork(answer, book)) return 'same_work';
  const sk = seriesKey(answer.title);
  if (sk && seriesKey(book.title) === sk) return 'same_series';
  if (shareAuthor(answer, book) && titleStem(answer.title) === titleStem(book.title)) return 'same_run';
  if (!book.curated && (book.popularity ?? 0) < 3) return 'obscure';
  return null;
}

/** Same genre, or published within 40 years of the answer. */
export function isPlausible(answer: RuleBook, book: RuleBook) {
  const genre = answer.genre != null && answer.genre === book.genre;
  const era = answer.year != null && book.year != null && Math.abs(answer.year - book.year) <= 40;
  return genre || era;
}

/**
 * Pick distractors the way the server does: drop the ineligible, keep one
 * record per work, rank by same genre, then same era, then curated and
 * popularity. `tiebreak` orders equal books (the server uses a per-day hash).
 */
export function pickDistractors(answer: RuleBook, pool: readonly RuleBook[], count: number, tiebreak: (b: RuleBook) => string = (b) => b.id): RuleBook[] {
  const seen = new Set<string>();
  const eligible = pool
    .filter((b) => b.id !== answer.id && !distractorProblem(answer, b))
    .sort((a, b) => Number(!!b.curated) - Number(!!a.curated) || (b.popularity ?? 0) - (a.popularity ?? 0))
    .filter((b) => {
      const key = `${workTitle(b.title)}|${foldText(b.authors[0] ?? '')}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  const genre = (b: RuleBook) => Number(answer.genre != null && b.genre === answer.genre);
  const era = (b: RuleBook) => Number(answer.year != null && b.year != null && Math.abs(answer.year - b.year) <= 40);
  return eligible
    .sort((a, b) => genre(b) - genre(a) || era(b) - era(a) || Number(!!b.curated) - Number(!!a.curated) || (b.popularity ?? 0) - (a.popularity ?? 0) || tiebreak(a).localeCompare(tiebreak(b)))
    .slice(0, count);
}

/** Problems with a scheduled candidate list (for the audit script). */
export function candidateListProblems(answer: RuleBook, list: readonly RuleBook[], min = 50): string[] {
  const out: string[] = [];
  if (list.length < min) out.push(`only ${list.length} candidates (min ${min})`);
  const hits = list.filter((b) => sameWork(answer, b));
  if (hits.length !== 1) out.push(`${hits.length} records of the answer's work (want 1)`);
  for (const b of list) {
    if (b.id === answer.id) continue;
    const p = distractorProblem({ ...answer }, { ...b, curated: true });
    if (p && p !== 'same_work') out.push(`${b.title}: ${p}`);
  }
  const keys = list.map((b) => `${workTitle(b.title)}|${foldText(b.authors[0] ?? '')}`);
  const dupes = keys.filter((k, i) => keys.indexOf(k) !== i);
  if (dupes.length) out.push(`duplicate works: ${[...new Set(dupes)].join(', ')}`);
  return out;
}
