import { supabase } from '@/lib/supabase';

/**
 * Spine colours, taken from each book's cover by the spine-colors Edge
 * Function and stored on the book. There is no public database of real
 * spines, so the shelf draws each spine from these colours with the title
 * and author, the way bookshelf apps do.
 */
export type SpineColors = { bg: string; ink: string; accent: string };
type Stored = { v?: number; bg?: string; ink?: string; accent?: string; failed?: boolean } | null;

const HEX = /^#[0-9a-f]{6}$/i;
const valid = (s: Stored): SpineColors | null => (s && !s.failed && HEX.test(s.bg ?? '') && HEX.test(s.ink ?? '') && HEX.test(s.accent ?? '') ? { bg: s.bg!, ink: s.ink!, accent: s.accent! } : null);

/**
 * The stored spines of these books. Books whose cover has not been read yet
 * are sent to the Edge Function (in the background; it stores what it finds).
 * Never throws: until the colours exist (or if the database is older), books
 * get a cloth binding.
 */
export async function loadSpines(ids: string[]): Promise<Record<string, SpineColors>> {
  const out: Record<string, SpineColors> = {};
  const missing: string[] = [];
  for (let i = 0; i < ids.length; i += 150) {
    const { data, error } = await supabase.from('books').select('id, cover_url, spine').in('id', ids.slice(i, i + 150));
    if (error) return out; // e.g. the spine column is not there yet
    for (const b of (data ?? []) as unknown as { id: string; cover_url: string | null; spine: Stored }[]) {
      const s = valid(b.spine);
      if (s) out[b.id] = s;
      else if (b.cover_url && !b.spine) missing.push(b.id);
    }
  }
  for (let i = 0; i < missing.length; i += 60) {
    try {
      const { data, error } = await supabase.functions.invoke('spine-colors', { body: { ids: missing.slice(i, i + 60) } });
      if (error) break;
      for (const [id, s] of Object.entries((data as { spines?: Record<string, Stored> })?.spines ?? {})) {
        const v = valid(s);
        if (v) out[id] = v;
      }
    } catch {
      break;
    }
  }
  return out;
}
