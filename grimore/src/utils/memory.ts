/** Pure helpers for the daily Memory game (unit tested). The server is the authority on time and pairs. */

export type MemoryFace = {
  kind: 'cover' | 'title';
  title: string;
  titles?: Record<string, string>;
  authors?: string[];
  cover_url?: string | null;
};

export type MemoryRules = { pairs: number; cols: number; mismatchFree: number; mismatchPenalty: number; hintPenalty: number; timeCap: number };

export const MEMORY_DEFAULTS: MemoryRules = { pairs: 8, cols: 4, mismatchFree: 8, mismatchPenalty: 2, hintPenalty: 10, timeCap: 600 };

/** Rules from the daily payload, with the defaults the server also uses. */
export function memoryRules(payload: Record<string, unknown> | null | undefined): MemoryRules {
  const n = (k: string, d: number) => (typeof payload?.[k] === 'number' && Number.isFinite(payload[k]) ? (payload[k] as number) : d);
  return {
    pairs: n('pairs', MEMORY_DEFAULTS.pairs),
    cols: n('cols', MEMORY_DEFAULTS.cols),
    mismatchFree: n('mismatch_free', MEMORY_DEFAULTS.mismatchFree),
    mismatchPenalty: n('mismatch_penalty', MEMORY_DEFAULTS.mismatchPenalty),
    hintPenalty: n('hint_penalty', MEMORY_DEFAULTS.hintPenalty),
    timeCap: n('time_cap', MEMORY_DEFAULTS.timeCap),
  };
}

/** Seconds added by mismatches: nothing for the first `free`, then `per` each. */
export function mismatchPenalty(mismatches: number, rules: Pick<MemoryRules, 'mismatchFree' | 'mismatchPenalty'> = MEMORY_DEFAULTS) {
  return Math.max(0, Math.floor(mismatches) - rules.mismatchFree) * rules.mismatchPenalty;
}

/** Final time the way the server computes it: elapsed + mismatch penalty + hints. */
export function memoryTime(elapsedSeconds: number, mismatches: number, hints: number, rules: MemoryRules = MEMORY_DEFAULTS) {
  return Math.max(0, Math.ceil(elapsedSeconds)) + mismatchPenalty(mismatches, rules) + Math.max(0, hints) * rules.hintPenalty;
}

/**
 * Card size for a cols x rows grid that fits the box: 2:3 cards, `gap` between
 * them, as large as the width and the height both allow.
 */
export function memoryCardSize(width: number, height: number, cols = 4, rows = 4, gap = 8) {
  const byWidth = (width - gap * (cols - 1)) / cols;
  const byHeight = ((height - gap * (rows - 1)) / rows) * (2 / 3);
  const w = Math.max(0, Math.floor(Math.min(byWidth, byHeight > 0 ? byHeight : byWidth)));
  return { width: w, height: Math.floor((w * 3) / 2), gridWidth: w * cols + gap * (cols - 1) };
}

export type CardLabelStrings = { faceDown: string; cover: string; title: string; matched: string };
const EN_LABELS: CardLabelStrings = { faceDown: 'Card {{n}}, face down', cover: 'Card {{n}}, {{title}} cover', title: 'Card {{n}}, title {{title}}', matched: '{{label}}, matched' };
const fill = (tpl: string, v: Record<string, string>) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k: string) => v[k] ?? '');

/** Accessible name of a card: "Card 5, face down" / "Card 5, Dune cover" / "Card 5, title Dune". */
export function cardLabel(index: number, face: Pick<MemoryFace, 'kind'> | null | undefined, title?: string, found = false, strings: CardLabelStrings = EN_LABELS) {
  const n = String(index + 1);
  if (!face) return fill(strings.faceDown, { n });
  const label = fill(face.kind === 'cover' ? strings.cover : strings.title, { n, title: title ?? '' }).replace(/\s+/g, ' ').trim();
  return found ? fill(strings.matched, { label }) : label;
}

/**
 * Mismatches spent on each pair: found_after holds the running mismatch count
 * when each pair was found, in order.
 */
export function pairCosts(foundAfter: readonly number[]) {
  return foundAfter.map((v, i) => Math.max(0, v - (i ? foundAfter[i - 1] : 0)));
}

/** One square per pair, in the order found: no positions, so no spoilers. */
export function memorySquares(foundAfter: readonly number[], pairs = 8) {
  const squares: string[] = pairCosts(foundAfter).map((c) => (c === 0 ? '🟩' : c <= 2 ? '🟨' : '🟧'));
  while (squares.length < pairs) squares.push('⬛');
  const half = Math.ceil(pairs / 2);
  return `${squares.slice(0, half).join('')}\n${squares.slice(half).join('')}`;
}

export function memoryShareText(name: string, number: number, won: boolean, seconds: number | null, moves: number, foundAfter: readonly number[], pairs = 8) {
  const time = won && seconds !== null ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : 'not this time';
  return `Grimore ${name} #${number} · ${time} · ${moves} moves\n${memorySquares(foundAfter, pairs)}`;
}
