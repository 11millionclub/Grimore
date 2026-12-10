#!/usr/bin/env node
/**
 * Flags Clues sets that would spoil or confuse the game: a clue containing a
 * word of the title (original or any local title), clues that are too short
 * or too long, repeated clues, or not exactly 5 clues. Also audits the
 * candidate lists of scheduled Clues days.
 *
 *   node scripts/validate-clues.mjs --seed
 *       Offline: checks the clue sets written in supabase/migrations.
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/validate-clues.mjs
 *       Live: checks every clue set (English and clues_i18n) against the
 *       book's original and local titles, and the candidate lists of today's
 *       and future Clues days. Read-only.
 *
 * Options: --min=15 --max=140 (clue length), --json (machine-readable output).
 * Exit code 1 when anything is flagged.
 * Needs Node 22.18+ (runs the shared TypeScript rules directly).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { checkClues, describeIssue } from '../src/utils/clue-check.ts';
import { candidateListProblems } from '../src/utils/game-rules.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]));
const opts = { min: Number(args.min ?? 15), max: Number(args.max ?? 140) };

/** Parse seed_clues / fix_clues('Title', array['...', ...]) calls from the migrations (later ones win). */
function seedSets() {
  const dir = join(root, 'supabase/migrations');
  const sets = new Map();
  const unq = (s) => s.replace(/''/g, "'");
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) {
    const sql = readFileSync(join(dir, f), 'utf8');
    for (const m of sql.matchAll(/(?:seed_clues|fix_clues)\(\s*'((?:[^']|'')*)'\s*,\s*array\[((?:[^\]]|\n)*?)\]\s*\)/g)) {
      const clues = [...m[2].matchAll(/'((?:[^']|'')*)'/g)].map((x) => unq(x[1]));
      sets.set(unq(m[1]), { title: unq(m[1]), titles: [unq(m[1])], clues, i18n: {}, source: f });
    }
  }
  return [...sets.values()];
}

async function rest(path) {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, or use --seed.');
  const res = await fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

async function liveSets() {
  const rows = await rest('clue_sets?select=id,book_id,clues,clues_i18n,validated_at,books(title)');
  let local = [];
  try {
    local = await rest('book_titles?select=book_id,lang,title');
  } catch {
    // book_titles not created yet (migration 0050): original titles only.
  }
  return rows.map((r) => {
    const mine = local.filter((t) => t.book_id === r.book_id);
    return { title: r.books?.title ?? r.book_id, titles: [r.books?.title ?? '', ...mine.map((t) => t.title)], clues: r.clues, i18n: r.clues_i18n ?? {}, validated: !!r.validated_at };
  });
}

async function candidateAudit() {
  const today = new Date().toISOString().slice(0, 10);
  const days = await rest(`daily_challenges?select=id,challenge_date,public_payload,daily_challenge_solutions(answer_book_id)&game=eq.clues&challenge_date=gte.${today}&order=challenge_date`);
  const out = [];
  for (const d of days) {
    const list = d.public_payload?.candidates;
    if (!Array.isArray(list)) {
      out.push({ day: d.challenge_date, problems: ['no candidate list (scheduled before migration 0052)'] });
      continue;
    }
    const answerId = d.daily_challenge_solutions?.answer_book_id ?? d.daily_challenge_solutions?.[0]?.answer_book_id;
    const toRule = (c) => ({ id: c.id, title: c.title, authors: c.authors ?? [], curated: true });
    const answer = list.find((c) => c.id === answerId);
    const problems = answer ? candidateListProblems(toRule(answer), list.map(toRule)) : ['the answer is not in the list'];
    if (problems.length) out.push({ day: d.challenge_date, problems });
  }
  return out;
}

const sets = args.seed ? seedSets() : await liveSets();
const report = [];
for (const s of sets) {
  const issues = checkClues(s.clues, s.titles, opts).map((i) => `en: ${describeIssue(i)}`);
  for (const [lang, clues] of Object.entries(s.i18n ?? {})) {
    if (!Array.isArray(clues)) issues.push(`${lang}: not a list`);
    else issues.push(...checkClues(clues, s.titles, opts).map((i) => `${lang}: ${describeIssue(i)}`));
  }
  if (issues.length) report.push({ title: s.title, issues });
}
const days = args.seed ? [] : await candidateAudit();

if (args.json) console.log(JSON.stringify({ checked: sets.length, sets: report, days }, null, 2));
else {
  console.log(`Checked ${sets.length} clue sets (clues ${opts.min}–${opts.max} characters).`);
  for (const r of report) console.log(`\n✗ ${r.title}\n  - ${r.issues.join('\n  - ')}`);
  for (const d of days) console.log(`\n✗ Clues ${d.day}\n  - ${d.problems.join('\n  - ')}`);
  console.log(report.length || days.length ? `\n${report.length} clue sets and ${days.length} days flagged.` : '\nAll clear.');
}
process.exit(report.length || days.length ? 1 : 0);
