import { supabase } from '@/lib/supabase';
import type { TitleMap } from '@/utils/local-titles';

/** Set once the server says book_titles does not exist (migration 0050 not applied): stop asking. */
let unavailable = false;
const MISSING = new Set(['42P01', 'PGRST205', 'PGRST200']);

/**
 * Local titles of some books: { bookId: { pt: 'O Nome da Rosa', ... } }.
 * Returns {} when the table is not there yet, so screens fall back to books.title.
 */
export async function getBookTitles(ids: readonly string[]): Promise<Record<string, TitleMap>> {
  const list = [...new Set(ids.filter(Boolean))];
  if (unavailable || !list.length) return {};
  const out: Record<string, TitleMap> = {};
  for (let i = 0; i < list.length; i += 100) {
    const { data, error } = await supabase.from('book_titles').select('book_id, lang, title').in('book_id', list.slice(i, i + 100));
    if (error) {
      if (MISSING.has(error.code ?? '')) unavailable = true;
      return out;
    }
    for (const r of data ?? []) (out[r.book_id] ??= {})[r.lang] = r.title;
  }
  return out;
}
