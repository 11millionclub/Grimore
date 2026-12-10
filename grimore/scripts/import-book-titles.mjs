#!/usr/bin/env node
/**
 * Fills public.book_titles (migration 0050) with the titles of each book in
 * other languages, from Wikidata (labels and titles of the work and of its
 * editions) and Open Library (editions that state a language), then writes a
 * CSV of the books still missing a Portuguese or Spanish title.
 *
 *   SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<service role key> \
 *     node scripts/import-book-titles.mjs [options]
 *
 * Options
 *   --langs=pt,pt-BR,es,fr,de,it  languages to import (default)
 *   --scope=games                 books that can appear in games: curated books, books
 *                                 with a clue set and today's/future Clues candidates
 *                                 (default); --scope=curated; --scope=all
 *   --report=book-titles-missing.csv   where to write the report (default)
 *   --dry-run                     fetch and report, write nothing to the database
 *   --import-csv=<file>           load titles you typed into the report's pt_title /
 *                                 es_title columns (stored as source 'manual'), then exit
 *   --contact=<email or url>      added to the User-Agent, as Wikidata asks of bots
 *
 * Never overwrites a 'manual' title. Re-running is safe (upserts).
 * Needs Node 22.18+ (runs the shared TypeScript helpers directly).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { bestTitlePerLang, mergeTitles, normaliseTag, olLanguage, wikidataLanguage } from '../src/utils/local-titles.ts';

const DEFAULT_LANGS = ['pt', 'pt-BR', 'es', 'fr', 'de', 'it'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function parseArgs(argv) {
  const a = Object.fromEntries(argv.map((x) => x.replace(/^--/, '').split('=')).map(([k, ...v]) => [k, v.length ? v.join('=') : true]));
  return {
    langs: (typeof a.langs === 'string' ? a.langs.split(',') : DEFAULT_LANGS).map(normaliseTag).filter(Boolean),
    scope: a.scope ?? 'games',
    report: typeof a.report === 'string' ? a.report : 'book-titles-missing.csv',
    dryRun: !!a['dry-run'],
    importCsv: typeof a['import-csv'] === 'string' ? a['import-csv'] : null,
    contact: typeof a.contact === 'string' ? a.contact : null,
  };
}

/** fetch with retries on 429 / 5xx and network errors. */
async function get(url, init = {}, tries = 4) {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url, init);
      if (res.status !== 429 && res.status < 500) return res;
      if (i >= tries) return res;
      await sleep(Number(res.headers.get('retry-after')) * 1000 || 1000 * 2 ** i);
    } catch (e) {
      if (i >= tries) throw e;
      await sleep(1000 * 2 ** i);
    }
  }
}

// ------------------------------------------------------------------ Supabase
export function supabaseClient(url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY) {
  if (!url || !key) throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (the service role key: it can write book_titles).');
  const base = `${url.replace(/\/$/, '')}/rest/v1/`;
  const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
  return {
    async select(path) {
      const out = [];
      for (let from = 0; ; from += 1000) {
        const res = await get(base + path, { headers: { ...headers, Range: `${from}-${from + 999}` } });
        if (!res.ok) throw new Error(`GET ${path}: ${res.status} ${await res.text()}`);
        const rows = await res.json();
        out.push(...rows);
        if (rows.length < 1000) return out;
      }
    },
    async upsert(table, rows) {
      for (let i = 0; i < rows.length; i += 500) {
        const res = await get(`${base}${table}?on_conflict=book_id,lang`, {
          method: 'POST',
          headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify(rows.slice(i, i + 500)),
        });
        if (!res.ok) throw new Error(`POST ${table}: ${res.status} ${await res.text()}`);
      }
    },
  };
}

const authorsOf = (b) => (b.book_authors ?? []).filter((x) => (x.role ?? 'author') === 'author').map((x) => x.authors?.name).filter(Boolean);

export async function loadBooks(db, scope) {
  const cols = 'id,title,first_published_year,open_library_work_key,is_curated,book_authors(role,authors(name))';
  if (scope === 'all') return db.select(`books?select=${cols}`);
  const curated = await db.select(`books?select=${cols}&is_curated=eq.true`);
  if (scope === 'curated') return curated;
  const ids = new Set(curated.map((b) => b.id));
  const extra = new Set();
  for (const r of await db.select('clue_sets?select=book_id')) if (!ids.has(r.book_id)) extra.add(r.book_id);
  const today = new Date().toISOString().slice(0, 10);
  for (const d of await db.select(`daily_challenges?select=public_payload&game=eq.clues&challenge_date=gte.${today}`))
    for (const c of d.public_payload?.candidates ?? []) if (!ids.has(c.id)) extra.add(c.id);
  const more = [];
  const list = [...extra];
  for (let i = 0; i < list.length; i += 100) more.push(...(await db.select(`books?select=${cols}&id=in.(${list.slice(i, i + 100).join(',')})`)));
  return [...curated, ...more];
}

// ------------------------------------------------------------------ Wikidata
const SPARQL = 'https://query.wikidata.org/sparql';
const q = (s) => JSON.stringify(s);

/** Wikidata titles by Open Library work id: { OL123W: { labels: {pt: ...}, editions: [{lang, title}] } } */
export async function wikidataByOlid(olids, langs, ua) {
  const wd = [...new Set(langs.map((l) => (l === 'pt-BR' ? 'pt-br' : l.toLowerCase())))];
  const out = {};
  for (let i = 0; i < olids.length; i += 40) {
    const batch = olids.slice(i, i + 40);
    const query = `SELECT ?olid ?kind ?label WHERE {
  VALUES ?olid { ${batch.map(q).join(' ')} }
  ?work wdt:P648 ?olid .
  { ?work rdfs:label ?label . BIND("label" AS ?kind) }
  UNION { ?work wdt:P1476 ?label . BIND("title" AS ?kind) }
  UNION { ?work wdt:P747 ?ed . ?ed wdt:P1476 ?label . BIND("edition" AS ?kind) }
  FILTER(LANG(?label) IN (${wd.map(q).join(', ')}))
}`;
    const res = await get(`${SPARQL}?format=json&query=${encodeURIComponent(query)}`, { headers: { Accept: 'application/sparql-results+json', 'User-Agent': ua } });
    if (!res.ok) throw new Error(`Wikidata: ${res.status}`);
    const json = await res.json();
    for (const b of json.results?.bindings ?? []) {
      const id = b.olid.value;
      const lang = wikidataLanguage(b.label['xml:lang']);
      if (!lang) continue;
      const cur = (out[id] ??= { labels: {}, editions: [] });
      if (b.kind.value === 'label' || b.kind.value === 'title') cur.labels[lang] ??= b.label.value;
      else cur.editions.push({ lang, title: b.label.value });
    }
    await sleep(process.env.IMPORT_NO_WAIT ? 0 : 500);
  }
  return out;
}

/** For a book Wikidata does not know by Open Library id: match English label + an author's name. */
export async function wikidataByTitle(title, authors, langs, ua) {
  if (!authors.length) return null;
  const wd = [...new Set(langs.map((l) => (l === 'pt-BR' ? 'pt-br' : l.toLowerCase())))];
  const query = `SELECT ?label WHERE {
  ?work rdfs:label ${q(title)}@en ; wdt:P50 ?author ; rdfs:label ?label .
  ?author rdfs:label ?an . FILTER(LANG(?an) = "en" && STR(?an) IN (${authors.map(q).join(', ')}))
  FILTER(LANG(?label) IN (${wd.map(q).join(', ')}))
} LIMIT 50`;
  const res = await get(`${SPARQL}?format=json&query=${encodeURIComponent(query)}`, { headers: { Accept: 'application/sparql-results+json', 'User-Agent': ua } });
  if (!res.ok) return null;
  const json = await res.json();
  const labels = {};
  for (const b of json.results?.bindings ?? []) {
    const lang = wikidataLanguage(b.label['xml:lang']);
    if (lang) labels[lang] ??= b.label.value;
  }
  await sleep(process.env.IMPORT_NO_WAIT ? 0 : 500);
  return Object.keys(labels).length ? labels : null;
}

// -------------------------------------------------------------- Open Library
export async function openLibraryTitles(workKey, ua) {
  const key = workKey.replace(/^\/?works\//, '');
  const entries = [];
  let url = `https://openlibrary.org/works/${key}/editions.json?limit=500`;
  for (let page = 0; url && page < 4; page++) {
    const res = await get(url, { headers: { 'User-Agent': ua } });
    if (!res.ok) break;
    const json = await res.json();
    for (const e of json.entries ?? []) {
      const langs = (e.languages ?? []).map((l) => olLanguage(l.key)).filter(Boolean);
      // An edition in several languages says nothing reliable about its title.
      if (langs.length === 1) entries.push({ lang: langs[0], title: e.title });
    }
    url = json.links?.next ? `https://openlibrary.org${json.links.next}` : null;
    await sleep(process.env.IMPORT_NO_WAIT ? 0 : 300);
  }
  return bestTitlePerLang(entries);
}

// ------------------------------------------------------------------ Combine
const wanted = (langs) => (lang) => langs.some((l) => l === lang || l.split('-')[0] === lang.split('-')[0]);

/** Rows to upsert for one book; manual titles are never replaced. Wikidata first, then Open Library. */
export function rowsFor(book, wikidata, openLibrary, langs, manual = new Set()) {
  const keep = wanted(langs);
  const rows = [];
  const pick = (map) => Object.fromEntries(Object.entries(map ?? {}).filter(([l]) => keep(l)));
  const wdTitles = mergeTitles(pick(wikidata?.labels), pick(bestTitlePerLang(wikidata?.editions ?? [])));
  const olTitles = pick(openLibrary);
  for (const [lang, title] of Object.entries(mergeTitles(wdTitles, olTitles))) {
    if (manual.has(`${book.id}|${lang}`)) continue;
    rows.push({ book_id: book.id, lang, title, source: wdTitles[lang] ? 'wikidata' : 'openlibrary' });
  }
  return rows;
}

const csvCell = (v) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV of books with no Portuguese or no Spanish title (any region counts). */
export function missingReport(books, titlesByBook) {
  const head = ['book_id', 'title', 'authors', 'year', 'open_library_work_key', 'missing', 'pt_title', 'es_title'];
  const lines = [head.join(',')];
  for (const b of books) {
    const langs = Object.keys(titlesByBook.get(b.id) ?? {});
    const has = (l) => langs.some((x) => x.split('-')[0] === l);
    const missing = ['pt', 'es'].filter((l) => !has(l));
    if (!missing.length) continue;
    lines.push([b.id, b.title, authorsOf(b).join('; '), b.first_published_year ?? '', b.open_library_work_key ?? '', missing.join(' '), '', ''].map(csvCell).join(','));
  }
  return lines.join('\n') + '\n';
}

/** Minimal CSV parser (quoted cells, commas and newlines inside quotes). */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') row.push(cell), (cell = '');
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell), rows.push(row), (row = []), (cell = '');
    } else cell += c;
  }
  if (cell || row.length) row.push(cell), rows.push(row);
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim()));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

/** Manual rows from a completed report: pt_title -> 'pt', es_title -> 'es' (or any <lang>_title column). */
export function manualRows(records) {
  const rows = [];
  for (const r of records) {
    if (!/^[0-9a-f-]{36}$/i.test(r.book_id ?? '')) continue;
    for (const [k, v] of Object.entries(r)) {
      const m = /^([a-z]{2,3}(?:-[A-Za-z]{2})?)_title$/.exec(k);
      const lang = m && normaliseTag(m[1]);
      if (lang && v) rows.push({ book_id: r.book_id, lang, title: v, source: 'manual' });
    }
  }
  return rows;
}

// --------------------------------------------------------------------- Main
export async function main(argv = process.argv.slice(2), log = console.log) {
  const opts = parseArgs(argv);
  const db = supabaseClient();
  const ua = `GrimoreTitleImporter/1.0${opts.contact ? ` (${opts.contact})` : ''}`;

  if (opts.importCsv) {
    const rows = manualRows(parseCsv(readFileSync(opts.importCsv, 'utf8')));
    if (!opts.dryRun) await db.upsert('book_titles', rows);
    log(`${opts.dryRun ? 'Would load' : 'Loaded'} ${rows.length} manual titles from ${opts.importCsv}.`);
    return { rows };
  }

  const books = await loadBooks(db, opts.scope);
  log(`${books.length} books (${opts.scope}); languages: ${opts.langs.join(', ')}.`);
  const existing = await db.select('book_titles?select=book_id,lang,title,source');
  const manual = new Set(existing.filter((r) => r.source === 'manual').map((r) => `${r.book_id}|${r.lang}`));

  const olids = [...new Set(books.map((b) => b.open_library_work_key).filter(Boolean).map((k) => k.replace(/^\/?works\//, '')))];
  const wd = await wikidataByOlid(olids, opts.langs, ua);
  log(`Wikidata knows ${Object.keys(wd).length} of ${olids.length} Open Library works.`);

  const rows = [];
  let n = 0;
  for (const b of books) {
    const key = b.open_library_work_key?.replace(/^\/?works\//, '');
    let w = key ? wd[key] : null;
    if (!w) {
      const labels = await wikidataByTitle(b.title, authorsOf(b), opts.langs, ua);
      if (labels) w = { labels, editions: [] };
    }
    const ol = key ? await openLibraryTitles(key, ua) : {};
    rows.push(...rowsFor(b, w, ol, opts.langs, manual));
    if (++n % 10 === 0) log(`  ${n}/${books.length}`);
  }
  if (!opts.dryRun) await db.upsert('book_titles', rows);
  log(`${opts.dryRun ? 'Would write' : 'Wrote'} ${rows.length} titles (${rows.filter((r) => r.source === 'wikidata').length} Wikidata, ${rows.filter((r) => r.source === 'openlibrary').length} Open Library).`);

  const all = new Map();
  for (const r of [...existing, ...rows]) all.set(r.book_id, { ...(all.get(r.book_id) ?? {}), [r.lang]: r.title });
  const csv = missingReport(books, all);
  writeFileSync(opts.report, csv);
  log(`${csv.trim().split('\n').length - 1} books still miss a Portuguese or Spanish title: see ${opts.report}.`);
  log(`Fill its pt_title / es_title columns and run: node scripts/import-book-titles.mjs --import-csv=${opts.report}`);
  return { rows, csv };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((e) => {
    console.error(e.message ?? e);
    process.exit(1);
  });
}
