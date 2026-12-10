/**
 * Local titles: pick the title a reader knows ("O Nome da Rosa") and match
 * searches against every title of a book. Pure functions, unit tested, and
 * also used by scripts/import-book-titles.mjs (keep this file free of app imports).
 */

export type TitleMap = Record<string, string>;

/** Lower case, no accents, punctuation as spaces, single spaces. */
export function foldText(s: string | null | undefined): string {
  return (s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

const base = (tag: string) => tag.split('-')[0].toLowerCase();

/** Canonical BCP 47 casing: 'pt-br' -> 'pt-BR', 'EN' -> 'en'. Null when not a language tag. */
export function normaliseTag(tag: string | null | undefined): string | null {
  const m = /^([a-zA-Z]{2,3})(?:[-_]([a-zA-Z0-9]{2,8}))?$/.exec((tag ?? '').trim());
  if (!m) return null;
  const region = m[2] ? (m[2].length === 2 ? m[2].toUpperCase() : m[2][0].toUpperCase() + m[2].slice(1).toLowerCase()) : null;
  return region ? `${m[1].toLowerCase()}-${region}` : m[1].toLowerCase();
}

/**
 * The reader's languages in order: their reading languages (from onboarding),
 * then the device locales. Duplicates removed, tags normalised.
 */
export function readerLanguages(preferred: readonly string[] | null | undefined, device: readonly string[] = []): string[] {
  const out: string[] = [];
  for (const t of [...(preferred ?? []), ...device]) {
    const n = normaliseTag(t);
    if (n && !out.includes(n)) out.push(n);
  }
  return out;
}

/** The local title for the first language we have, else the original title. */
export function pickTitle(original: string, titles: TitleMap | null | undefined, langs: readonly string[]): { title: string; lang: string | null } {
  const entries = Object.entries(titles ?? {}).filter(([, v]) => !!v && v.trim().length > 0);
  if (!entries.length) return { title: original, lang: null };
  for (const want of langs) {
    const w = normaliseTag(want);
    if (!w) continue;
    // Exact tag, then the bare language ('pt' for 'pt-BR'), then any region of it ('pt-BR' for 'pt').
    const hit =
      entries.find(([k]) => normaliseTag(k) === w) ??
      entries.find(([k]) => normaliseTag(k) === base(w)) ??
      entries.find(([k]) => base(k) === base(w));
    if (hit) return { title: hit[1], lang: normaliseTag(hit[0]) };
    // English readers see the catalogue title when there is no 'en' entry.
    if (base(w) === 'en') return { title: original, lang: null };
  }
  return { title: original, lang: null };
}

/** True when every word of the query appears in one of the fields (accent- and case-insensitive). */
export function matchesQuery(fields: readonly (string | null | undefined)[], query: string): boolean {
  const words = foldText(query).split(' ').filter(Boolean);
  if (!words.length) return true;
  const hay = fields.map(foldText).filter(Boolean);
  return words.every((w) => hay.some((h) => h.includes(w)));
}

/** Open Library / MARC language codes to BCP 47. */
const MARC: Record<string, string> = {
  eng: 'en', por: 'pt', spa: 'es', fre: 'fr', fra: 'fr', ger: 'de', deu: 'de', ita: 'it', dut: 'nl', nld: 'nl',
  cat: 'ca', glg: 'gl', rus: 'ru', pol: 'pl', swe: 'sv', dan: 'da', nor: 'no', fin: 'fi', cze: 'cs', ces: 'cs',
  rum: 'ro', ron: 'ro', hun: 'hu', gre: 'el', ell: 'el', tur: 'tr', jpn: 'ja', chi: 'zh', zho: 'zh', kor: 'ko',
  ara: 'ar', heb: 'he',
};
export function olLanguage(code: string | null | undefined): string | null {
  const c = (code ?? '').replace('/languages/', '').trim().toLowerCase();
  return MARC[c] ?? null;
}

/** Wikidata language codes ('pt-br', 'es', 'zh-hans') to our tags; null for ones we skip. */
export function wikidataLanguage(code: string | null | undefined): string | null {
  const c = (code ?? '').toLowerCase();
  if (c === 'pt-br') return 'pt-BR';
  if (/^[a-z]{2,3}$/.test(c)) return c;
  return null;
}

/** Most frequent title per language (ties: the shorter one, then alphabetical). Ignores blanks. */
export function bestTitlePerLang(entries: readonly { lang: string | null; title: string | null | undefined }[]): TitleMap {
  const count = new Map<string, Map<string, { title: string; n: number }>>();
  for (const e of entries) {
    const lang = normaliseTag(e.lang);
    const title = (e.title ?? '').replace(/\s+/g, ' ').trim();
    if (!lang || !title || title.length > 500) continue;
    const byTitle = count.get(lang) ?? new Map();
    const key = foldText(title);
    const cur = byTitle.get(key) ?? { title, n: 0 };
    cur.n += 1;
    byTitle.set(key, cur);
    count.set(lang, byTitle);
  }
  const out: TitleMap = {};
  for (const [lang, byTitle] of count) {
    const best = [...byTitle.values()].sort((a, b) => b.n - a.n || a.title.length - b.title.length || a.title.localeCompare(b.title))[0];
    if (best) out[lang] = best.title;
  }
  return out;
}

/**
 * Merge title sources: earlier sources win per language. A title equal to the
 * original is kept: it records that the work is known by that name there.
 */
export function mergeTitles(...sources: TitleMap[]): TitleMap {
  const out: TitleMap = {};
  for (const src of sources)
    for (const [lang, title] of Object.entries(src)) {
      const tag = normaliseTag(lang);
      const t = (title ?? '').trim();
      if (!tag || !t || out[tag]) continue;
      out[tag] = t;
    }
  return out;
}
