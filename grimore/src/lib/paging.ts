import { unwrap } from './errors';

/** The API returns at most this many rows per request, whatever `limit` asks for. */
export const API_MAX_ROWS = 1000;

/**
 * Every row of a query, fetched 1000 at a time. The query must have a stable
 * order (end it with a unique column) or rows could repeat between pages.
 */
export async function allRows<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>, max = 20_000): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < max; from += API_MAX_ROWS) {
    const rows = (unwrap(await page(from, from + API_MAX_ROWS - 1)) ?? []) as T[];
    out.push(...rows);
    if (rows.length < API_MAX_ROWS) break;
  }
  return out;
}

/** Splits a list of ids: they travel in the URL, which has a length limit (150 ids is about 6 KB). */
export function chunks<T>(list: readonly T[], size = 150): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}
