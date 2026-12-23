import type { Page, Route } from '@playwright/test';

/**
 * Fixture data that stands in for Supabase in mock mode, so the UI can be
 * exercised without network access or a real account.
 */
export const ME = '11111111-1111-4111-8111-111111111111';
const FRIEND = '22222222-2222-4222-8222-222222222222';
const now = Date.now();
const today = new Date().toISOString().slice(0, 10);

const book = (id: string, title: string, author: string, year: number) => ({
  id,
  title,
  cover_url: null as string | null,
  first_published_year: year,
  page_count_estimate: 320,
  normalized_title: title.toLowerCase(),
  moods: ['reflective', 'dark'],
  book_authors: [{ position: 0, role: 'author', authors: { id: `a${id}`, name: author, nationality_code: 'GB' } }],
});
const BOOKS = [
  book('b1', 'One Hundred Years of Solitude', 'Gabriel García Márquez', 1967),
  book('b2', 'Mrs Dalloway', 'Virginia Woolf', 1925),
  book('b3', 'Blindness', 'José Saramago', 1995),
  book('b4', 'Beloved', 'Toni Morrison', 1987),
  book('b5', 'The Remains of the Day', 'Kazuo Ishiguro', 1989),
  book('b6', 'Things Fall Apart', 'Chinua Achebe', 1958),
];
const card = (b: (typeof BOOKS)[number]) => ({ id: b.id, title: b.title, authors: [b.book_authors[0].authors.name], cover_url: null });

export const profile = {
  id: ME,
  username: 'test.reader',
  display_name: 'Test Reader',
  bio: 'Reads slowly, underlines everything.',
  avatar_url: null,
  country_code: 'PT',
  city: 'Lisboa',
  is_private: false,
  onboarding_completed_at: '2026-11-10T10:00:00Z',
  socials: { instagram: 'test.reader', goodreads: 'testreader' },
  created_at: '2026-11-10T10:00:00Z',
  updated_at: '2026-11-10T10:00:00Z',
};
const friend = { ...profile, id: FRIEND, username: 'ines.reads', display_name: 'Inês Costa', bio: null, city: 'Porto', socials: {} };

const statuses = ['reading', 'read', 'read', 'want_to_read', 'reading', 'read'];
type Entry = { id: string; status: string; rating: number | null; progress_percent: number | null; current_page: number | null; started_on: string | null; finished_on: string | null; book: (typeof BOOKS)[number] } & Record<string, unknown>;
const entries: Entry[] = BOOKS.map((b, i) => ({
  id: `e${i}`,
  status: statuses[i],
  rating: statuses[i] === 'read' ? 4 : null,
  progress_percent: statuses[i] === 'reading' ? 42 : null,
  current_page: statuses[i] === 'reading' ? 134 : null,
  started_on: '2026-11-02',
  finished_on: statuses[i] === 'read' ? '2026-11-08' : null,
  notes: null,
  is_private: false,
  is_owned: true,
  added_at: '2026-11-10T10:00:00Z',
  updated_at: '2026-11-12T10:00:00Z',
  book: b,
}));

/** Memory: 8 books, each as a cover card and a title card. Layout = book index per card. */
const MEM_BOOKS = ['Dune', 'Beloved', 'Blindness', 'Mrs Dalloway', 'Things Fall Apart', 'Rebecca', 'Kindred', 'Middlemarch'].map((title, i) => ({
  id: `m${i}`,
  title,
  authors: ['Fixture Author'],
  cover_url: `https://covers.test/m${i}.svg`,
  titles: title === 'Dune' ? { pt: 'Duna' } : {},
}));
export const MEM_LAYOUT = [0, 5, 2, 7, 1, 4, 6, 3, 3, 6, 4, 1, 7, 2, 5, 0];
const memKind = (i: number) => (MEM_LAYOUT.indexOf(MEM_LAYOUT[i]) === i ? 'cover' : 'title');
const memFace = (i: number) => {
  const b = MEM_BOOKS[MEM_LAYOUT[i]];
  return memKind(i) === 'cover' ? { kind: 'cover', title: b.title, titles: b.titles, authors: b.authors, cover_url: b.cover_url } : { kind: 'title', title: b.title, titles: b.titles, authors: b.authors };
};
const mem = { open: null as number | null, found: [] as number[], moves: 0, mismatches: 0, foundAfter: [] as number[], hint: [] as number[], status: null as null | 'in_progress' | 'won' | 'lost', startedAt: '' };
function resetMemory() {
  Object.assign(mem, { open: null, found: [], moves: 0, mismatches: 0, foundAfter: [], hint: [], status: null, startedAt: '' });
}
function memoryGame() {
  const done = mem.status === 'won' || mem.status === 'lost';
  const elapsed = mem.startedAt ? Math.max(1, Math.round((Date.now() - Date.parse(mem.startedAt)) / 1000)) : 0;
  return {
    id: 'g2',
    game: 'memory',
    number: 1,
    challenge_date: today,
    payload: { pairs: 8, cols: 4, pair_type: 'cover_title', covers: MEM_BOOKS.map((b) => b.cover_url).sort(), mismatch_free: 8, mismatch_penalty: 2, hint_penalty: 10, time_cap: 600 },
    attempt: mem.status
      ? { status: mem.status, started_at: mem.startedAt, completed_at: done ? new Date().toISOString() : null, penalty_seconds: Math.max(0, mem.mismatches - 8) * 2 + mem.hint.length * 5, time_seconds: done ? elapsed : null, misses: mem.mismatches, hints_used: mem.hint.length ? 1 : 0, xp_awarded: done ? 15 : 0 }
      : null,
    view: {
      cards: 16,
      open: mem.open === null ? null : { index: mem.open, face: memFace(mem.open) },
      found: mem.found.map((i) => ({ index: i, face: memFace(i) })),
      hint: mem.hint.map((i) => ({ index: i, face: memFace(i) })),
      moves: mem.moves,
      mismatches: mem.mismatches,
      found_after: mem.foundAfter,
    },
    solution: done ? { books: MEM_BOOKS.map((b) => ({ ...b })) } : null,
  };
}
function memoryFlip(index: number | null) {
  if (!mem.status) mem.status = 'in_progress';
  if (mem.status !== 'in_progress' || index === null) return memoryGame();
  if (index < 0 || index > 15) return { error: { code: '22023', message: 'invalid_index' } };
  if (mem.found.includes(index)) return { error: { code: '22023', message: 'already_found' } };
  if (mem.open === index) return { ...memoryGame(), flip: { index, face: memFace(index), matched: null, pair: null } };
  if (mem.open === null) {
    mem.open = index;
    return { ...memoryGame(), flip: { index, face: memFace(index), matched: null, pair: null } };
  }
  const first = mem.open;
  const matched = MEM_LAYOUT[first] === MEM_LAYOUT[index];
  mem.open = null;
  mem.moves += 1;
  if (matched) {
    mem.found.push(first, index);
    mem.foundAfter.push(mem.mismatches);
    if (mem.found.length === 16) mem.status = 'won';
  } else mem.mismatches += 1;
  return { ...memoryGame(), flip: { index, face: memFace(index), matched, pair: [first, index] } };
}

/** Clues: 56 candidates; the answer is The Name of the Rose, also known as O Nome da Rosa. */
const ROSE = { id: 'c-rose', title: 'The Name of the Rose', authors: ['Umberto Eco'], cover_url: null, titles: { pt: 'O Nome da Rosa', es: 'El nombre de la rosa' } };
const CANDIDATES = [
  ...BOOKS.map((b) => ({ ...card(b), titles: {} as Record<string, string> })),
  ...Array.from({ length: 49 }, (_, i) => ({ id: `c${i}`, title: `Fixture Novel ${i + 1}`, authors: [`Writer ${i + 1}`], cover_url: null, titles: {} as Record<string, string> })),
];
CANDIDATES.splice(23, 0, ROSE);
const clues = { status: null as null | 'in_progress' | 'won' | 'lost', misses: [] as string[], shown: 1 };
const CLUES = ['Published in the early 1980s', 'A historical mystery novel', 'Set in a remote Italian abbey in 1327', 'A Franciscan friar investigates a series of deaths', 'The killer guards a lost book by Aristotle'];
function cluesGame() {
  const done = clues.status === 'won' || clues.status === 'lost';
  return {
    id: 'g3',
    game: 'clues',
    number: 4,
    challenge_date: today,
    payload: { total_clues: 5, max_misses: 5, candidates: CANDIDATES },
    attempt: clues.status ? { status: clues.status, started_at: new Date(now).toISOString(), completed_at: done ? new Date().toISOString() : null, penalty_seconds: clues.misses.length * 10, time_seconds: done ? 58 : null, misses: clues.misses.length, hints_used: 0, xp_awarded: done ? 15 : 0 } : null,
    view: { clues: CLUES.slice(0, done ? 5 : clues.shown), clues_i18n: {}, misses: clues.misses.map((id) => CANDIDATES.find((c) => c.id === id)) },
    solution: done ? { book: ROSE } : null,
  };
}
function cluesGuess(book: string) {
  if (!clues.status) clues.status = 'in_progress';
  if (clues.status !== 'in_progress') return cluesGame();
  if (!CANDIDATES.some((c) => c.id === book)) return { error: { code: '22023', message: 'invalid_option' } };
  if (book === ROSE.id) clues.status = 'won';
  else if (!clues.misses.includes(book)) {
    clues.misses.push(book);
    clues.shown = Math.min(5, clues.shown + 1);
    if (clues.misses.length >= 5) clues.status = 'lost';
  }
  return cluesGame();
}

const hangman = {
  id: 'g1',
  game: 'hangman',
  number: 4,
  challenge_date: today,
  payload: { mask: 'The ____ of the ____', max_misses: 6, year: 1980, genre: 'Mystery & Crime' },
  attempt: null,
  view: { mask: 'The ____ of the ____', guessed: [], misses: 0, hinted: false },
  solution: null,
};
const timeline = { id: 'g4', game: 'timeline', number: 4, challenge_date: today, payload: { books: BOOKS.slice(0, 5).map(card) }, attempt: null, view: { locked: [null, null, null, null, null], last: null }, solution: null };
/** A past Hidden cover day, still readable. */
const oldCover = { id: 'g0', game: 'cover', number: 4, challenge_date: '2026-12-01', payload: { cover_url: 'https://covers.openlibrary.org/b/id/1-L.jpg', max_errors: 4, options: BOOKS.map(card) }, attempt: null, view: { wrong: [], removed: [], level: 0 }, solution: null };
const todayGames = () => [hangman, memoryGame(), cluesGame(), timeline];
const gameById = (id: string) => [...todayGames(), oldCover].find((g) => g.id === id) ?? hangman;

/** Stateful game RPCs (they need the request body). */
function gameRpc(path: string, raw: string | null): { status: number; body: unknown } | null {
  if (!['rpc/get_game_state', 'rpc/start_game', 'rpc/memory_flip', 'rpc/clues_guess', 'rpc/game_hint'].includes(path)) return null;
  const body = (raw ? JSON.parse(raw) : {}) as { p_challenge?: string; p_index?: number | null; p_book?: string };
  const id = body.p_challenge ?? 'g1';
  let out: unknown;
  if (path === 'rpc/memory_flip') out = memoryFlip(body.p_index ?? null);
  else if (path === 'rpc/clues_guess') out = cluesGuess(body.p_book ?? '');
  else if (path === 'rpc/start_game') {
    if (id === 'g2' && !mem.status) Object.assign(mem, { status: 'in_progress', startedAt: new Date().toISOString() });
    if (id === 'g3' && !clues.status) clues.status = 'in_progress';
    out = gameById(id);
  } else if (path === 'rpc/game_hint' && id === 'g2') {
    if (!mem.hint.length && mem.status === 'in_progress') {
      const b = [0, 1, 2, 3, 4, 5, 6, 7].find((k) => !mem.found.includes(MEM_LAYOUT.indexOf(k)))!;
      mem.hint = MEM_LAYOUT.map((x, i) => (x === b ? i : -1)).filter((i) => i >= 0);
    }
    out = memoryGame();
  } else out = gameById(id);
  const err = (out as { error?: { code: string; message: string } }).error;
  return err ? { status: 400, body: { code: err.code, message: err.message, details: null, hint: null } } : { status: 200, body: out };
}

const community = {
  id: 'cm1',
  slug: 'night-readers',
  name: 'Night Readers',
  tagline: 'For those who read after midnight.',
  description: null,
  cover_scene: 'moonlit-reading-room',
  host_id: FRIEND,
  price_cents: null,
  max_members: null,
  rules: {},
  reading_book_id: 'b3',
  reading_note: 'Chapters 9 to 12 this week',
  member_count: 42,
  created_at: today,
  updated_at: today,
  host: friend,
  reading: BOOKS[2],
};
const listing = {
  id: 'l1',
  seller_id: FRIEND,
  book_id: 'b1',
  user_book_id: null,
  mode: 'both',
  price_cents: 900,
  currency: 'EUR',
  condition: 'very_good',
  edition: 'Penguin, 2014',
  note: 'Read once.',
  is_rare: false,
  city: 'Lisboa',
  status: 'active',
  created_at: today,
  updated_at: today,
  book: BOOKS[0],
  seller: { ...friend, city: 'Lisboa' },
};
const feed = [
  {
    item_type: 'review',
    id: 'r1',
    user_id: FRIEND,
    book_id: 'b3',
    kind: 'review',
    rating: 4.5,
    headline: 'A parable that refuses to look away',
    body: 'Harrowing and strangely tender.',
    has_spoilers: false,
    like_count: 12,
    comment_count: 3,
    created_at: new Date(now - 3600e3).toISOString(),
    page: null,
    quote: null,
    stars: 4.5,
    days: null,
    audience: 'public',
    community_id: null,
  },
];

type MockOptions = { newReader?: boolean; /** Real-looking covers and a fuller library, for screenshots. */ covers?: boolean; /** Library room shown on My Grimore. */ library?: string; /** Saved My Grimore look overrides. */ corner?: Record<string, unknown> };

/** Invented sagas and stand-alones to fill the shelves in screenshot runs. */
/** Spine palettes like the Edge Function makes them (cover colour, title ink, accent). */
const SPINES = [
  { v: 1, bg: '#341714', ink: '#f4eee2', accent: '#c9a24a' },
  { v: 1, bg: '#1c173b', ink: '#f4eee2', accent: '#1a75b7' },
  { v: 1, bg: '#71b8dd', ink: '#1a1714', accent: '#ed9815' },
  { v: 1, bg: '#cbd1db', ink: '#0d1015', accent: '#0d1015' },
  { v: 1, bg: '#7a1f2b', ink: '#f4eee2', accent: '#e8c27a' },
  { v: 1, bg: '#e9dcc3', ink: '#3a2a1a', accent: '#8a3b2a' },
  { v: 1, bg: '#1f3d2e', ink: '#e9e2c8', accent: '#d9b866' },
  { v: 1, bg: '#f2c14e', ink: '#1a1714', accent: '#2a4d7a' },
  { v: 1, bg: '#242424', ink: '#f4eee2', accent: '#c0392b' },
  { v: 1, bg: '#d96c8a', ink: '#1a1714', accent: '#3b1f4a' },
];

const EXTRA = [
  ['The Ashen Crown (The Ember Throne, #1)', 'Mara Vell'],
  ['A Court of Cinders (The Ember Throne, #2)', 'Mara Vell'],
  ['The Last Empress (The Ember Throne, #3)', 'Mara Vell'],
  ['Song of Blood and Stone (Stoneborn, #1)', 'Ilya Marsh'],
  ['The Witch Collector (Stoneborn, #2)', 'Ilya Marsh'],
  ['Ruin Rising (Stoneborn, #3)', 'Ilya Marsh'],
  ['The Starless Sea', 'Odile Fenn'],
  ['Vows of Vengeance', 'Odile Fenn'],
  ['The Raven Heir (Crowmarch, #1)', 'Teodor Hale'],
  ['Wings of Obsidian (Crowmarch, #2)', 'Teodor Hale'],
  ['The Moonlit Court (Crowmarch, #3)', 'Teodor Hale'],
  ['The Silent Realm', 'Wren Ashdown'],
  ['A Touch of Darkness', 'Wren Ashdown'],
  ['The Frosted Throne', 'Pell Quine'],
  ['Echoes of Velaris', 'Pell Quine'],
  ['The Ivory Tower', 'Sabine Rook'],
  ['Shadow and Ember', 'Sabine Rook'],
  ['A Realm of Ash', 'Lior Dane'],
] as const;
const PALETTE = ['#5E1A22', '#1E2748', '#1E3A2D', '#3B2346', '#17171B', '#E8DDC6', '#173C42', '#6E3A1E'];

/** A simple painted cover as SVG, so screenshots show real-looking books without network access. */
export function coverSvg(id: string, title: string) {
  let h = 0;
  for (const ch of id + title) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const bg = PALETTE[h % PALETTE.length];
  const light = bg === '#E8DDC6';
  const ink = light ? '#4a2c14' : '#E2C27A';
  const words = title.replace(/\(.*\)/, '').trim().split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > 11 && cur) {
      lines.push(cur);
      cur = w;
    } else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  const text = lines.map((l, i) => `<text x="100" y="${110 + i * 26}" font-family="Georgia, serif" font-size="22" fill="${ink}" text-anchor="middle">${l.toUpperCase()}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300" viewBox="0 0 200 300"><defs><radialGradient id="r" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="${bg}" stop-opacity="0.75"/><stop offset="1" stop-color="${bg}"/></radialGradient></defs><rect width="200" height="300" fill="${bg}"/><rect width="200" height="300" fill="url(#r)"/><rect x="10" y="10" width="180" height="280" fill="none" stroke="${ink}" stroke-width="2"/><rect x="16" y="16" width="168" height="268" fill="none" stroke="${ink}" stroke-width="0.8"/>${text}<path d="M100 200 l14 22 -14 22 -14 -22z" fill="${ink}"/><circle cx="100" cy="60" r="14" fill="none" stroke="${ink}" stroke-width="2"/></svg>`;
}

function rows(path: string, q: URLSearchParams, single: boolean, opts: MockOptions = {}): unknown {
  const status = (q.get('status') ?? '').replace('eq.', '');
  switch (path) {
    case 'rpc/get_today_games':
      return todayGames();
    case 'reading_sessions':
      return [{ id: 's1', pages_read: 30, created_at: new Date(now - 86400e3).toISOString(), note: null, user_book_id: entries[0]?.id ?? 'e0', user_book: { book: entries[0]?.book ?? BOOKS[0] } }];
    case 'reviews':
      return single ? null : [];
    case 'rpc/get_reading_streak':
      return { current: 6, longest: 12, today_pages: 24, daily_goal: 30, week: [] };
    case 'rpc/get_game_leaderboard':
      return [{ rank: 1, user_id: FRIEND, username: friend.username, display_name: friend.display_name, avatar_url: null, time_seconds: 41, tries: 1, is_me: false }];
    case 'rpc/get_weekly_leaderboard':
      return [];
    case 'rpc/get_achievements':
      return [{ id: 'first_day', name: 'First Day', description: 'Complete your first daily game.', icon: 'star', category: 'games', xp_reward: 10, earned_at: today, progress: 1, target: 1 }];
    case 'rpc/list_conversations':
      return [];
    case 'rpc/my_house':
      if (opts.newReader) return [{ house_id: null, house_hidden: false, house_assigned_at: null }];
      return [{ house_id: 'wanderers', house_hidden: false, house_assigned_at: new Date(now - 30 * 86400e3).toISOString() }];
    case 'rpc/reader_houses':
      return [
        { user_id: FRIEND, house_id: 'weavers' },
        { user_id: ME, house_id: 'wanderers' },
      ];
    case 'rpc/submit_sorting':
      return { house: 'weavers', scores: { wanderers: 35, weavers: 215, luminaries: 10, seekers: 25 }, tie_break: false, multi: false };
    case 'rpc/can_take_sorting':
      return false;
    case 'rpc/book_moods':
      return [{ mood: 'dark', n: 10 }, { mood: 'cosy', n: 4 }, { mood: 'tense', n: 9 }];
    case 'rpc/discover_books':
      return [
        { id: 'b3', title: 'Blindness', cover_url: null, pages: 326, year: 1995, moods: ['dark', 'tense'], tropes: ['found-family'], spice: 1.5, spice_votes: 2, authors: 'José Saramago' },
      ];
    case 'rpc/export_my_data':
      return { app: 'Grimore', exported_at: today, user_id: ME, data: { library: [] } };
    case 'rpc/log_progress_percent':
      return { user_book_id: 'e0', percent: 40, page: 130, total: 326, percent_logged: 40, post_id: null };
    case 'profile_private':
      return single ? null : [];
    case 'house_seasons':
      return [{ id: 1, name: 'Season 1', starts_at: new Date(now - 10 * 86400e3).toISOString(), ends_at: new Date(now + 74 * 86400e3).toISOString(), winner_house_id: null }];
    case 'rpc/get_house_standings':
      return [
        { season_id: 1, house_id: 'weavers', points: 4200, active_members: 30, members: 41, points_per_member: 140 },
        { season_id: 1, house_id: 'wanderers', points: 3900, active_members: 30, members: 38, points_per_member: 130 },
        { season_id: 1, house_id: 'seekers', points: 3300, active_members: 30, members: 35, points_per_member: 110 },
        { season_id: 1, house_id: 'luminaries', points: 2400, active_members: 24, members: 30, points_per_member: 100 },
      ];
    case 'rpc/house_duels':
      return [
        { house_id: 'wanderers', rival_id: 'weavers', points: 1160, contributors: 20, points_per_member: 58 },
        { house_id: 'weavers', rival_id: 'wanderers', points: 756, contributors: 18, points_per_member: 42 },
        { house_id: 'luminaries', rival_id: 'seekers', points: 372, contributors: 12, points_per_member: 31 },
        { house_id: 'seekers', rival_id: 'luminaries', points: 858, contributors: 22, points_per_member: 39 },
      ];
    case 'rpc/house_contributors':
      return { total: 3, hidden: 1, members: [{ user_id: ME, username: 'test.reader', display_name: 'Test Reader', avatar_url: null, points: 246 }, { user_id: FRIEND, username: friend.username, display_name: friend.display_name, avatar_url: null, points: null }] };
    case 'rpc/my_house_points':
      return [{ action: 'play', points: 120 }, { action: 'solve', points: 90 }, { action: 'streak', points: 36 }];
    case 'rpc/my_ritual':
      return [];
    case 'rpc/my_week_games':
      return [{ game: 'hangman', played: 2, solved: 2, days: 2 }];
    case 'rpc/house_top_contributors':
      return [{ user_id: FRIEND, username: friend.username, display_name: friend.display_name, avatar_url: null, points: 310 }];
    case 'rpc/reader_marks':
      return [{ item_key: 'badge:founding', season_id: 1 }];
    case 'user_items':
      return [{ item_key: 'badge:founding', source: 'earned', season_id: 1, expires_at: null }];
    case 'sorting_results':
      return [{ scores: { wanderers: 120, weavers: 30, luminaries: 25, seekers: 15 }, house_id: 'wanderers', quiz_version: 2, created_at: new Date(now - 30 * 86400e3).toISOString() }];
    case 'rpc/house_balance':
      return [];
    case 'rpc/wheel_spins_left':
      return 2;
    case 'rpc/use_wheel_spin':
      return 1;
    case 'rpc/book_tags':
      return [{ book_id: 'b4', tag: 'slow-burn', n: 2 }];
    case 'rpc/log_reading_session':
      return [{ minutes_today: 25, minutes_book: 140 }];
    case 'rpc/my_wallet':
      return [{ earned: 1240, spent: 500, balance: 740 }];
    case 'point_rewards':
      return [
        { id: 'shop-10', kind: 'shop_discount', title: '10% off in the shop', description: 'One-time code', cost_points: 500, item_key: null, discount_percent: 10 },
        { id: 'shop-30', kind: 'shop_discount', title: '30% off in the shop', description: 'One-time code', cost_points: 1300, item_key: null, discount_percent: 30 },
        { id: 'item-lamp', kind: 'corner_item', title: 'Brass reading lamp', description: null, cost_points: 600, item_key: 'lamp', discount_percent: null },
      ];
    case 'point_redemptions':
      return [{ id: 'red1', reward_id: 'shop-10', points: 500, code: 'GRIM-AB12CD34', created_at: new Date(now - 86400e3).toISOString() }];
    case 'rpc/redeem_reward':
      return { reward: 'item-lamp', code: null, balance: 140 };
    case 'rpc/my_age_band':
      return 'adult';
    case 'analytics_events':
      return null;
    case 'rpc/suggest_communities':
      return [{ id: 'cm1', match: 94 }];
    case 'rpc/search_catalogue':
      return BOOKS.map((b) => ({ id: b.id, title: b.title, cover_url: null, first_published_year: b.first_published_year, authors: b.book_authors[0].authors.name, score: 1 }));
    case 'profiles': {
      const me = opts.newReader ? { ...profile, onboarding_completed_at: null } : profile;
      const username = (q.get('username')?.startsWith('eq.') ? q.get('username')!.slice(3) : '');
      const id = (q.get('id')?.startsWith('eq.') ? q.get('id')!.slice(3) : '');
      const list = [me, friend].filter((p) => (!username || p.username === username) && (!id || p.id === id));
      return single ? (list[0] ?? null) : list;
    }
    case 'user_preferences':
      return { user_id: ME, show_spoilers: false, daily_pages_goal: 30, appearance: 'dark', notification_settings: {} };
    case 'user_books': {
      const bookId = (q.get('book_id') ?? '').replace('eq.', '');
      let list = status ? entries.filter((e) => e.status === status) : entries;
      if (bookId) list = list.filter((e) => e.book.id === bookId);
      return single ? (list[0] ?? null) : list;
    }
    case 'reading_goals':
      return single ? { id: 'g', target_books: 40, year: new Date().getFullYear() } : [];
    case 'books': {
      // Spine colours (what the spine-colors Edge Function stores), for the books on the shelf.
      if ((q.get('select') ?? '').includes('spine')) {
        const ids = (q.get('id') ?? '').replace(/^in\.\(|\)$/g, '').split(',').filter(Boolean);
        return ids.map((id, i) => ({ id, cover_url: 'x', spine: SPINES[(id.length * 7 + i * 5) % SPINES.length] }));
      }
      const id = (q.get('id')?.startsWith('eq.') ? q.get('id')!.slice(3) : '');
      const list = id ? BOOKS.filter((b) => b.id === id) : BOOKS;
      const detail = (b: (typeof BOOKS)[number]) => ({ ...b, description: b.id === 'b3' ? 'A city goes blind.' : null, subtitle: null, primary_genre_id: 1 });
      return single ? (list[0] ? detail(list[0]) : null) : list.map(detail);
    }
    case 'book_authors': {
      const id = (q.get('book_id') ?? '').replace('eq.', '');
      return BOOKS.filter((b) => !id || b.id === id).flatMap((b) => b.book_authors);
    }
    case 'book_genres':
      return [{ genres: { id: 1, name: 'Literary Fiction', slug: 'literary-fiction' } }];
    case 'corners':
      return { user_id: ME, theme: 'forest', frame: 'gold', shelf: 'theme', name_style: 'plain', pack: 'reader', widgets: ['status', 'top4', 'reading', 'goal', 'shelf'], status_text: 'Reading Blindness on the train', song: null, pinned_review_id: null, badge_ids: [], library: opts.library ?? 'classic', updated_at: today, ...(opts.corner ?? {}) };
    case 'corner_items':
      return [
        { key: 'theme:forest', kind: 'theme', name: 'Forest', price_cents: null, sort_order: 1 },
        { key: 'theme:holo', kind: 'theme', name: 'Holographic', price_cents: 199, sort_order: 2 },
        { key: 'frame:gold', kind: 'frame', name: 'Gold', price_cents: 99, sort_order: 1 },
        { key: 'theme:house-wanderers', kind: 'theme', name: 'Wanderers banner', price_cents: null, sort_order: 100, house_id: 'wanderers', source: 'starter' },
        { key: 'frame:house-wanderers', kind: 'frame', name: 'Wanderers frame', price_cents: null, sort_order: 100, house_id: 'wanderers', source: 'starter' },
        { key: 'name:house-wanderers', kind: 'name', name: 'Wanderers name colour', price_cents: null, sort_order: 100, house_id: 'wanderers', source: 'starter' },
        { key: 'badge:house-wanderers', kind: 'badge', name: 'Wanderers badge', price_cents: null, sort_order: 100, house_id: 'wanderers', source: 'starter' },
        { key: 'badge:founding', kind: 'badge', name: 'Founding member', price_cents: null, sort_order: 220, house_id: null, source: 'earned' },
        { key: 'ribbon:season-gold', kind: 'ribbon', name: 'Gold season ribbon', price_cents: null, sort_order: 202, house_id: null, source: 'earned' },
        { key: 'frame:house-wanderers-animated', kind: 'frame', name: 'Animated Wanderers frame', price_cents: 299, sort_order: 110, house_id: 'wanderers', source: 'paid' },
        { key: 'theme:house-weavers-premium-a', kind: 'theme', name: 'Weavers: Woven Hearth', price_cents: 199, sort_order: 110, house_id: 'weavers', source: 'paid' },
      ];
    case 'corner_purchases':
      return [{ item_key: 'frame:gold' }];
    case 'communities':
      return single ? community : [community];
    case 'market_listings':
      return single ? listing : [listing];
    case 'rpc/my_invite_code':
      return 'ABCD2345';
    case 'rpc/redeem_invite':
      return { points: 50 };
    case 'invite_redemptions':
    case 'point_grants':
      return single ? null : [];
    case 'feed_items':
      return feed;
    case 'genres':
      if ((q.get('id') ?? '').startsWith('eq.')) return single ? { id: 1, slug: 'literary-fiction', name: 'Literary Fiction' } : [{ id: 1, slug: 'literary-fiction', name: 'Literary Fiction' }];
      return [
        { id: 1, slug: 'literary-fiction', name: 'Literary Fiction' },
        { id: 2, slug: 'romance', name: 'Romance' },
        { id: 6, slug: 'fantasy', name: 'Fantasy' },
      ];
    case 'post_comments':
    case 'review_comments':
      return [{ id: 'pc1', body: 'This chapter ruined me, the ending reveals who did it!', created_at: new Date(now - 600e3).toISOString(), parent_id: null, author: { id: FRIEND, username: friend.username, display_name: friend.display_name, avatar_url: null } }];
    case 'content_reports':
      return null;
    case 'reading_lists':
      return single ? { id: 'rl1' } : [{ id: 'rl1', title: 'Summer reads', description: null, is_public: true, reading_list_books: [{ position: 0, book: { id: BOOKS[0].id, title: BOOKS[0].title, cover_url: null } }] }];
    case 'reading_list_books':
      return [{ position: 0, book: BOOKS[0] }];
    case 'user_favorite_books':
      return BOOKS.slice(0, 4).map((b, i) => ({ position: i, book: b }));
    default:
      return single ? null : [];
  }
}

const initial = JSON.stringify(entries);
function resetLibrary() {
  entries.splice(0, entries.length, ...(JSON.parse(initial) as Entry[]));
  writes.length = 0;
  resetMemory();
  Object.assign(clues, { status: null, misses: [], shown: 1 });
}

/** Writes the app made, for assertions. */
export const writes: { method: string; path: string; body: unknown }[] = [];

const utcToday = () => new Date().toISOString().slice(0, 10);
const violation = (e: Partial<Entry>) => !!(e.finished_on && e.started_on && e.finished_on < e.started_on);

/**
 * Library writes keep state and apply the same rules as the database:
 * the status-date trigger and the finished_on >= started_on check.
 */
const READ_RPCS = new Set(['rpc/book_tags', 'rpc/wheel_spins_left', 'rpc/my_wallet', 'rpc/get_house_standings', 'rpc/my_house', 'rpc/reader_marks', 'rpc/reader_houses']);

function writeUserBooks(method: string, path: string, q: URLSearchParams, raw: string | null): { status: number; body: unknown } | null {
  if (method === 'GET') return null;
  const body = raw ? JSON.parse(raw) : null;
  // Read-only RPCs are POSTs too; they are not writes.
  if (!READ_RPCS.has(path)) writes.push({ method, path, body });
  const fail = { status: 400, body: { code: '23514', message: 'new row for relation "user_books" violates check constraint "user_books_check"' } };
  const applyDates = (e: Entry) => {
    if (e.status === 'reading' && !e.started_on) e.started_on = utcToday();
    if (e.status === 'read') {
      if (!e.finished_on) e.finished_on = utcToday();
      e.progress_percent = 100;
    }
  };
  if (path === 'user_books' && method === 'POST') {
    const rows = (Array.isArray(body) ? body : [body]) as Partial<Entry & { book_id: string }>[];
    for (const r of rows) {
      const cur = entries.find((e) => e.book.id === r.book_id);
      const next = { ...(cur ?? { id: `e${entries.length}`, status: 'want_to_read', rating: null, progress_percent: null, current_page: null, started_on: null, finished_on: null, book: BOOKS.find((b) => b.id === r.book_id) ?? BOOKS[0] }), ...r } as Entry;
      delete (next as Record<string, unknown>).book_id;
      delete (next as Record<string, unknown>).user_id;
      applyDates(next);
      if (violation(next)) return fail;
      if (cur) Object.assign(cur, next);
      else entries.push(next);
    }
    return { status: 201, body: { id: 'e-new' } };
  }
  if (path === 'user_books' && method === 'DELETE') {
    const bookId = (q.get('book_id') ?? '').replace('eq.', '');
    const i = entries.findIndex((e) => e.book.id === bookId);
    if (i >= 0) entries.splice(i, 1);
    return { status: 204, body: null };
  }
  if (path === 'rpc/log_progress') {
    const b = body as { p_book: string; p_page: number };
    let cur = entries.find((e) => e.book.id === b.p_book);
    if (!cur) {
      cur = { id: `e${entries.length}`, status: 'reading', rating: null, progress_percent: null, current_page: null, started_on: utcToday(), finished_on: null, book: BOOKS.find((x) => x.id === b.p_book) ?? BOOKS[0] } as Entry;
      entries.push(cur);
    }
    const total = cur.book.page_count_estimate;
    const prev = cur.current_page ?? 0;
    const page = Math.min(b.p_page, total);
    cur.current_page = page;
    cur.progress_percent = Math.min(100, Math.round((page * 100) / total));
    if (['want_to_read', 'on_hold', 'dnf'].includes(cur.status)) cur.status = 'reading';
    applyDates(cur);
    return { status: 200, body: { user_book_id: cur.id, page, total, pages_logged: Math.max(page - prev, 0), post_id: null } };
  }
  if (path === 'reading_list_books' || path === 'reading_lists' || path === 'market_alerts' || path.startsWith('rpc/')) return null;
  return null;
}

/** Sign the browser in as the fixture reader and answer every Supabase call. */
export async function useMockBackend(page: Page, opts: MockOptions = {}) {
  resetLibrary();
  await page.route(/covers\.test\/m\d\.svg/, (route) => {
    const id = new URL(route.request().url()).pathname.slice(1).replace('.svg', '');
    return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: coverSvg(id, MEM_BOOKS.find((b) => b.id === id)?.title ?? id) });
  });
  if (opts.covers) {
    for (const e of entries) e.book = { ...e.book, cover_url: `https://covers.test/${e.book.id}.svg` };
    EXTRA.forEach(([title, author], i) => {
      const b = { ...book(`x${i}`, title, author, 2000 + i), cover_url: `https://covers.test/x${i}.svg`, page_count_estimate: 280 + (i * 53) % 400 };
      entries.push({ ...entries[1], id: `ex${i}`, status: i % 4 === 0 ? 'want_to_read' : 'read', rating: 5, book: b });
    });
    await page.route(/covers\.test\//, (route) => {
      const id = new URL(route.request().url()).pathname.slice(1).replace('.svg', '');
      const e = entries.find((x) => x.book.id === id);
      return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: coverSvg(id, e?.book.title ?? id) });
    });
  }
  await page.addInitScript((me) => {
    const token = `${btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${btoa(JSON.stringify({ sub: me, role: 'authenticated', exp: 4102444800 }))}.sig`;
    const session = { access_token: token, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user: { id: me, aud: 'authenticated', role: 'authenticated', email: 'test@example.com', app_metadata: {}, user_metadata: {}, created_at: '2026-11-10T10:00:00Z' } };
    // Supabase stores the session under sb-<project-ref>-auth-token; cover any ref.
    const orig = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key: string) {
      if (/^sb-.*-auth-token$/.test(key)) return JSON.stringify(session);
      return orig.call(this, key);
    };
  }, ME);
  await page.route(/\.supabase\.co\//, async (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname.startsWith('/auth/v1/')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    if (url.pathname.startsWith('/realtime/')) return route.abort();
    const path = url.pathname.replace('/rest/v1/', '');
    const single = (req.headers()['accept'] ?? '').includes('vnd.pgrst.object');
    if (req.method() === 'HEAD') return route.fulfill({ status: 200, body: '', headers: { 'content-range': '*/3', 'access-control-expose-headers': 'Content-Range' } });
    const game = gameRpc(path, req.postData());
    if (game) return route.fulfill({ status: game.status, contentType: 'application/json', body: JSON.stringify(game.body) });
    const write = writeUserBooks(req.method(), path, url.searchParams, req.postData());
    if (write) return route.fulfill({ status: write.status, contentType: 'application/json', body: JSON.stringify(write.body) });
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/3' }, body: JSON.stringify(rows(path, url.searchParams, single, opts)) });
  });
  // External book APIs and covers are not needed for UI checks.
  await page.route(/openlibrary\.org|googleapis\.com/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"docs":[],"items":[]}' }));
}
