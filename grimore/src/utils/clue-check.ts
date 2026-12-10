/**
 * Clue-set checks (unit tested; used by scripts/validate-clues.mjs).
 * A good set has 5 clues, vague to specific, of a readable length, and no clue
 * contains a word of the title (in any language we know the title in).
 * Keep this file free of app imports.
 */
import { foldText } from './local-titles.ts';

/** Words that say nothing about a title, in the languages we show. */
const STOP = new Set(
  `a an the of and or in on at to for with from by is it its as into
   o os as um uma uns umas de do da dos das e em no na nos nas por para com
   el la los las un una unos unas del y en con por para al
   le les une des du et au aux en dans sur pour avec
   der die das ein eine und im am zum zur von mit
   il lo gli i di e nel nella per con`
    .split(/\s+/)
    .filter(Boolean),
);

/** Significant words of a title: folded, 3+ letters, not a stop word, series part removed. */
export function titleWords(title: string): string[] {
  return [...new Set(foldText(title.replace(/\([^)]*\)/g, '')).split(' ').filter((w) => w.length >= 3 && !STOP.has(w)))];
}

export type ClueIssue =
  | { kind: 'count'; found: number }
  | { kind: 'title_word'; clue: number; word: string }
  | { kind: 'too_short' | 'too_long'; clue: number; length: number }
  | { kind: 'duplicate'; clue: number };

export const CLUE_MIN = 15;
export const CLUE_MAX = 140;

/** Problems with one clue set. `titles` = original title plus every local title. */
export function checkClues(clues: readonly string[], titles: readonly string[], opts: { min?: number; max?: number } = {}): ClueIssue[] {
  const min = opts.min ?? CLUE_MIN;
  const max = opts.max ?? CLUE_MAX;
  const out: ClueIssue[] = [];
  if (clues.length !== 5) out.push({ kind: 'count', found: clues.length });
  const words = [...new Set(titles.flatMap(titleWords))];
  const seen = new Set<string>();
  clues.forEach((raw, i) => {
    const clue = raw.trim();
    if (clue.length < min) out.push({ kind: 'too_short', clue: i, length: clue.length });
    if (clue.length > max) out.push({ kind: 'too_long', clue: i, length: clue.length });
    const folded = ` ${foldText(clue)} `;
    for (const w of words) if (folded.includes(` ${w} `)) out.push({ kind: 'title_word', clue: i, word: w });
    const key = foldText(clue);
    if (seen.has(key)) out.push({ kind: 'duplicate', clue: i });
    seen.add(key);
  });
  return out;
}

export function describeIssue(i: ClueIssue): string {
  switch (i.kind) {
    case 'count':
      return `${i.found} clues (want 5)`;
    case 'title_word':
      return `clue ${i.clue + 1} contains the title word "${i.word}"`;
    case 'too_short':
      return `clue ${i.clue + 1} is too short (${i.length} characters)`;
    case 'too_long':
      return `clue ${i.clue + 1} is too long (${i.length} characters)`;
    case 'duplicate':
      return `clue ${i.clue + 1} repeats another clue`;
  }
}
