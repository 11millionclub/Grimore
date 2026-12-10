-- GriMore — 0052 Daily Memory replaces Hidden cover; Clues gets a candidate list.
--
-- Apply after 0050 (book_titles) and 0051 (the 'memory' enum value).
--
-- MEMORY
--   16 cards (8 pairs) on a 4x4 board, the same for everyone each UTC day.
--   A pair is a book's cover and its title ('cover_title'), or two copies of
--   the cover ('cover_cover'); the pair type is a field of the daily payload.
--   The layout lives in daily_challenge_solutions (never readable by
--   readers). game_attempts.state only keeps what the reader has already
--   seen: the open card, the found cards, the hint. memory_flip returns the
--   face of one card per call; the server times the game.
--   Time = server time + mismatch_penalty (2 s) for every mismatched pair
--   after the first mismatch_free (8), + 10 s for the hint. 10 minutes = lost.
--
-- CLUES
--   The daily payload carries at least 50 public candidates (shuffled, the
--   answer is one of them, never marked). clues_guess only accepts those.
--   clue_sets gets per-language clue arrays (clues_i18n).
--
-- SCHEDULING
--   From the next UTC day: Memory instead of Hidden cover. Today's games and
--   attempts are not touched. Future Hidden cover days (nobody can have played
--   them) are removed and replaced; future Clues days get their candidates.
--   Past Hidden cover days, attempts and statistics stay readable.

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------
alter table public.clue_sets
  add column if not exists clues_i18n jsonb not null default '{}'::jsonb;
alter table public.clue_sets drop constraint if exists clue_sets_clues_i18n_shape;
alter table public.clue_sets add constraint clue_sets_clues_i18n_shape check (
  jsonb_typeof(clues_i18n) = 'object'
);
comment on column public.clue_sets.clues_i18n is
  'Optional translated clues: {"pt": ["...", x5], "es": [...]}. English (clues) is the fallback.';

insert into public.app_config (key, value) values ('memory_pair_type', '"cover_title"')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function private.is_v2_game(g public.game_type)
returns boolean language sql immutable set search_path = '' as $$
  select g::text in ('hangman', 'cover', 'clues', 'timeline', 'memory')
$$;

-- "The Ashen Crown (The Ember Throne, #1)" -> 'THE EMBER THRONE'; null when no series.
create or replace function private.series_key(p_title text)
returns text language sql immutable set search_path = '' as $$
  select nullif(btrim(private.fold((regexp_match(coalesce(p_title, ''), '\(([^()#]+?),?\s*#\s*[0-9.]+\)'))[1])), '')
$$;

-- Title without the series part, folded, first two words: groups
-- "Harry Potter and the ..." style runs by the same author.
create or replace function private.title_stem(p_title text)
returns text language sql immutable set search_path = '' as $$
  select array_to_string((regexp_split_to_array(btrim(regexp_replace(
           private.fold(regexp_replace(coalesce(p_title, ''), '\([^)]*\)', '', 'g')), '[^A-Z0-9 ]+', ' ', 'g')), '\s+'))[1:2], ' ')
$$;

-- How many readers have the book: "popular enough to be recognisable".
create or replace function private.book_popularity(p_book uuid)
returns int language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.user_books where book_id = p_book
$$;

-- A book card for the games plus its local titles ({"pt": "..."}).
create or replace function private.game_card(p_book uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_titles jsonb := '{}'::jsonb;
begin
  if to_regclass('public.book_titles') is not null then
    execute 'select coalesce(jsonb_object_agg(lang, title), ''{}''::jsonb) from public.book_titles where book_id = $1'
      into v_titles using p_book;
  end if;
  return (private.book_card(p_book) - 'first_published_year') || jsonb_build_object('titles', v_titles);
end;
$$;

-- Same work: same folded title and at least one shared author.
create or replace function private.same_work(p_a uuid, p_b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_a = p_b or exists (
    select 1 from public.books g, public.books t
    where g.id = p_a and t.id = p_b
      and private.fold(regexp_replace(g.title, '\([^)]*\)', '', 'g')) = private.fold(regexp_replace(t.title, '\([^)]*\)', '', 'g'))
      and exists (select 1 from public.book_authors x join public.book_authors y on y.author_id = x.author_id
                  where x.book_id = g.id and y.book_id = t.id))
$$;

-- ---------------------------------------------------------------------------
-- Clues: candidates
-- ---------------------------------------------------------------------------
-- p_size cards (the answer + plausible distractors), shuffled for the day.
-- Distractors: curated or read by 3+ readers, not the same work, not the same
-- series, not a same-author run ("Harry Potter and ..."), one record per work;
-- ranked by same genre, then same era (within 40 years), then popularity.
create or replace function private.clue_candidates(p_answer uuid, p_day date, p_size int default 60)
returns jsonb language sql stable security definer set search_path = '' as $$
  with ans as (
    select b.id, b.primary_genre_id, b.first_published_year,
           private.series_key(b.title) as sk, private.title_stem(b.title) as stem,
           array(select ba.author_id from public.book_authors ba where ba.book_id = b.id) as authors
    from public.books b where b.id = p_answer
  ), pool as (
    select b.id, b.title, b.primary_genre_id, b.first_published_year, b.is_curated, b.cover_url,
           private.book_popularity(b.id) as pop,
           (select ba.author_id from public.book_authors ba where ba.book_id = b.id and ba.role = 'author' order by ba.position limit 1) as first_author,
           array(select ba.author_id from public.book_authors ba where ba.book_id = b.id) as authors
    from public.books b, ans
    where b.id <> ans.id
  ), eligible as (
    select p.* from pool p, ans
    where (p.is_curated or p.pop >= 3)
      and not private.same_work(p.id, ans.id)
      and (ans.sk is null or private.series_key(p.title) is distinct from ans.sk)
      and not (p.authors && ans.authors and private.title_stem(p.title) = ans.stem)
  ), one_per_work as (
    select distinct on (private.fold(regexp_replace(e.title, '\([^)]*\)', '', 'g')), e.first_author) e.*
    from eligible e
    order by private.fold(regexp_replace(e.title, '\([^)]*\)', '', 'g')), e.first_author,
             e.is_curated desc, (e.cover_url is not null) desc, e.pop desc, e.id
  ), picked as (
    select o.id from one_per_work o, ans
    order by (o.primary_genre_id is not distinct from ans.primary_genre_id and o.primary_genre_id is not null) desc,
             (abs(coalesce(o.first_published_year, -9999) - coalesce(ans.first_published_year, 9999)) <= 40) desc,
             o.is_curated desc, o.pop desc, md5(o.id::text || p_day::text)
    limit greatest(p_size - 1, 1)
  )
  select coalesce(jsonb_agg(private.book_card(x.id) - 'first_published_year' order by md5(x.id::text || p_day::text || 'clues')), '[]'::jsonb)
  from (select id from picked union all select p_answer) x
$$;

-- ---------------------------------------------------------------------------
-- Memory: helpers
-- ---------------------------------------------------------------------------
create or replace function private.memory_last_used(p_book uuid)
returns date language sql stable security definer set search_path = '' as $$
  select max(dc.challenge_date) from public.daily_challenge_solutions s
  join public.daily_challenges dc on dc.id = s.challenge_id
  where dc.game = 'memory' and s.answer -> 'books' ? p_book::text
$$;

-- The board as this reader sees it: [{b: book id, k: 'c' | 't'}] x16.
-- Same for everyone unless the solution sets per_reader (then shuffled per reader).
create or replace function private.memory_layout(p_answer jsonb, p_user uuid)
returns jsonb language sql stable set search_path = '' as $$
  select case when coalesce((p_answer ->> 'per_reader')::boolean, false)
    then (select jsonb_agg(e order by md5(p_user::text || i::text)) from jsonb_array_elements(p_answer -> 'layout') with ordinality t(e, i))
    else p_answer -> 'layout' end
$$;

-- What a card shows when it is face up.
create or replace function private.memory_face(p_entry jsonb)
returns jsonb language sql stable security definer set search_path = '' as $$
  select case when p_entry ->> 'k' = 'c'
    then jsonb_build_object('kind', 'cover', 'cover_url', c ->> 'cover_url', 'title', c ->> 'title', 'titles', c -> 'titles', 'authors', c -> 'authors')
    else jsonb_build_object('kind', 'title', 'title', c ->> 'title', 'titles', c -> 'titles', 'authors', c -> 'authors')
  end
  from (select private.game_card((p_entry ->> 'b')::uuid) as c) x
$$;

-- Eight curated books with a cover, a mix of genres and eras, not used in
-- Memory in the last 60 days when the catalogue allows (otherwise the least
-- recently used), one record per work, no repeated cover image.
create or replace function private.memory_books(p_day date)
returns uuid[] language sql stable security definer set search_path = '' as $$
  with pool as (
    select distinct on (private.fold(b.title)) b.id, b.primary_genre_id, b.first_published_year, b.cover_url,
           private.memory_last_used(b.id) as lu
    from public.books b
    where b.is_curated and b.cover_url is not null and b.cover_url ~ '^https://'
    order by private.fold(b.title), b.id
  ), dedup as (
    select distinct on (p.cover_url) p.* from pool p order by p.cover_url, p.id
  ), ranked as (
    select d.*,
      (d.lu is not null and d.lu > p_day - 60) as recent,
      row_number() over (partition by d.primary_genre_id order by d.lu nulls first, md5(d.id::text || p_day::text)) as g_rank,
      row_number() over (partition by (coalesce(d.first_published_year, 0) / 50) order by d.lu nulls first, md5(d.id::text || p_day::text || 'era')) as e_rank
    from dedup d
  )
  select array(
    select r.id from ranked r
    order by r.recent, greatest(r.g_rank, r.e_rank), r.lu nulls first, md5(r.id::text || p_day::text || 'memory')
    limit 8)
$$;

-- Builds one day's Memory challenge. Returns its id, or null if there are not
-- enough books.
create or replace function private.schedule_memory(p_day date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_books uuid[];
  v_type text := coalesce(private.config('memory_pair_type') #>> '{}', 'cover_title');
  v_layout jsonb;
  v_challenge uuid;
begin
  if exists (select 1 from public.daily_challenges where game = 'memory' and challenge_date = p_day) then return null; end if;
  if v_type not in ('cover_title', 'cover_cover') then v_type := 'cover_title'; end if;
  v_books := private.memory_books(p_day);
  if coalesce(cardinality(v_books), 0) < 8 then return null; end if;
  select jsonb_agg(jsonb_build_object('b', x.b, 'k', x.k) order by md5(p_day::text || x.b::text || x.k || 'layout'))
  into v_layout
  from (select b, k from unnest(v_books) b cross join (values ('c'), (case when v_type = 'cover_cover' then 'c2' else 't' end)) v(k)) x;
  -- 'c2' only exists to keep the two cover cards apart while shuffling.
  select jsonb_agg(case when e ->> 'k' = 'c2' then jsonb_set(e, '{k}', '"c"') else e end order by i) into v_layout
  from jsonb_array_elements(v_layout) with ordinality t(e, i);

  insert into public.daily_challenges (game, challenge_date, difficulty, status, public_payload)
  values ('memory', p_day, 2, 'published', jsonb_build_object(
    'pairs', 8, 'cols', 4, 'pair_type', v_type,
    -- Unordered: lets the app preload the images without revealing positions.
    'covers', (select jsonb_agg(b.cover_url order by md5(b.cover_url)) from public.books b where b.id = any (v_books)),
    'mismatch_free', 8, 'mismatch_penalty', 2, 'hint_penalty', 10, 'time_cap', 600))
  returning id into v_challenge;
  insert into public.daily_challenge_solutions (challenge_id, answer)
  values (v_challenge, jsonb_build_object('layout', v_layout, 'books', to_jsonb(v_books), 'pair_type', v_type));
  return v_challenge;
end;
$$;

-- Switch the pair type of the days already scheduled from p_from (default:
-- tomorrow) and of every future day. Service role / SQL editor only.
create or replace function private.set_memory_pair_type(p_type text, p_from date default null)
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_from date := coalesce(p_from, public.utc_today() + 1);
  v_n int;
begin
  if p_type not in ('cover_title', 'cover_cover') then raise exception 'invalid_pair_type' using errcode = '22023'; end if;
  if v_from <= public.utc_today() then raise exception 'only_future_days' using errcode = '22023'; end if;
  insert into public.app_config (key, value) values ('memory_pair_type', to_jsonb(p_type))
  on conflict (key) do update set value = excluded.value;
  update public.daily_challenge_solutions s
  set answer = jsonb_set(jsonb_set(s.answer, '{pair_type}', to_jsonb(p_type)), '{layout}', (
    select jsonb_agg(jsonb_set(x.e, '{k}', to_jsonb(case when p_type = 'cover_cover' or x.n = 1 then 'c' else 't' end)) order by x.i)
    from (select e, i, row_number() over (partition by e ->> 'b' order by i) as n
          from jsonb_array_elements(s.answer -> 'layout') with ordinality t(e, i)) x))
  from public.daily_challenges c
  where c.id = s.challenge_id and c.game = 'memory' and c.challenge_date >= v_from;
  get diagnostics v_n = row_count;
  update public.daily_challenges set public_payload = jsonb_set(public_payload, '{pair_type}', to_jsonb(p_type))
  where game = 'memory' and challenge_date >= v_from;
  return v_n;
end;
$$;

-- ---------------------------------------------------------------------------
-- Finishing (adds the Memory achievement; otherwise as in 0012)
-- ---------------------------------------------------------------------------
create or replace function private.finish_attempt(p_attempt uuid, p_status public.attempt_status, p_score int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.game_attempts;
  v_xp int;
  v_day public.daily_activity;
  v_streak public.user_streaks;
  v_stats public.user_game_statistics;
  v_new_streak int;
  v_dist_key text;
  v_inserted int;
  v_needed int;
begin
  update public.game_attempts
     set status = p_status, score = p_score, completed_at = now()
   where id = p_attempt and status = 'in_progress'
  returning * into a;
  if a.id is null then return; end if;

  v_xp := case when a.game = 'quiz' then 10 else 15 end;
  insert into public.xp_transactions (user_id, amount, reason, source_type, source_key)
  values (a.user_id, v_xp, 'Completed ' || a.game::text, 'game', a.challenge_id::text)
  on conflict do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 1 then
    update public.game_attempts set xp_awarded = v_xp where id = a.id;
  else
    v_xp := 0;
  end if;

  insert into public.daily_activity as d (user_id, activity_date, games_completed, xp_earned)
  values (a.user_id, a.challenge_date, 1, v_xp)
  on conflict (user_id, activity_date) do update
    set games_completed = d.games_completed + 1, xp_earned = d.xp_earned + excluded.xp_earned
  returning * into v_day;

  insert into public.user_streaks (user_id) values (a.user_id) on conflict do nothing;
  select * into v_streak from public.user_streaks where user_id = a.user_id for update;
  if v_day.games_completed = 1 then
    v_new_streak := case
      when v_streak.last_active_date = a.challenge_date - 1 then v_streak.current_streak + 1
      when v_streak.last_active_date = a.challenge_date then v_streak.current_streak
      else 1 end;
    update public.user_streaks set
      current_streak = v_new_streak,
      longest_streak = greatest(longest_streak, v_new_streak),
      last_active_date = a.challenge_date,
      completed_days = completed_days + 1,
      updated_at = now()
    where user_id = a.user_id
    returning * into v_streak;
  end if;

  -- Perfect Day: every game of the day finished (4 in v2, 3 before).
  select count(*) into v_needed from public.daily_challenges
  where challenge_date = a.challenge_date and status = 'published' and private.is_v2_game(game);
  if v_needed = 0 then v_needed := 3; end if;
  if v_day.games_completed >= v_needed and not v_day.is_perfect then
    update public.daily_activity set is_perfect = true
     where user_id = a.user_id and activity_date = a.challenge_date;
    insert into public.xp_transactions (user_id, amount, reason, source_type, source_key)
    values (a.user_id, 15, 'Perfect Day', 'perfect_day', a.challenge_date::text)
    on conflict do nothing;
    get diagnostics v_inserted = row_count;
    if v_inserted = 1 then
      update public.daily_activity set xp_earned = xp_earned + 15
       where user_id = a.user_id and activity_date = a.challenge_date;
      update public.user_streaks set perfect_days = perfect_days + 1 where user_id = a.user_id
      returning * into v_streak;
    end if;
    perform private.award_achievement(a.user_id, 'perfect_day');
  end if;

  insert into public.user_game_statistics (user_id, game) values (a.user_id, a.game) on conflict do nothing;
  select * into v_stats from public.user_game_statistics where user_id = a.user_id and game = a.game for update;
  v_new_streak := case
    when v_stats.last_played_date = a.challenge_date - 1 then v_stats.current_streak + 1
    when v_stats.last_played_date = a.challenge_date then v_stats.current_streak
    else 1 end;
  v_dist_key := case
    when p_status <> 'won' then 'x'
    when private.is_v2_game(a.game) then (a.guesses_count + 1)::text
    else greatest(a.guesses_count, 1)::text end;
  update public.user_game_statistics set
    played = played + 1,
    won = won + case when p_status = 'won' then 1 else 0 end,
    current_streak = v_new_streak,
    longest_streak = greatest(longest_streak, v_new_streak),
    last_played_date = a.challenge_date,
    distribution = jsonb_set(distribution, array[v_dist_key],
      to_jsonb(coalesce((distribution ->> v_dist_key)::int, 0) + 1)),
    updated_at = now()
  where user_id = a.user_id and game = a.game
  returning * into v_stats;

  perform private.award_achievement(a.user_id, 'first_day');
  if v_streak.current_streak >= 3 then perform private.award_achievement(a.user_id, 'streak_3'); end if;
  if v_streak.current_streak >= 7 then perform private.award_achievement(a.user_id, 'streak_7'); end if;
  if v_streak.current_streak >= 30 then perform private.award_achievement(a.user_id, 'streak_30'); end if;
  if p_status = 'won' then
    if a.game = 'bookle' and a.guesses_count <= 3 then perform private.award_achievement(a.user_id, 'book_detective'); end if;
    if a.game = 'cover_reveal' and a.hints_used = 0 then perform private.award_achievement(a.user_id, 'cover_expert'); end if;
    if a.game = 'quiz' and v_stats.won >= 10 then perform private.award_achievement(a.user_id, 'literary_mind'); end if;
    if a.game = 'hangman' and a.guesses_count = 0 then perform private.award_achievement(a.user_id, 'flawless_hangman'); end if;
    if a.game = 'cover' and a.guesses_count = 0 and a.hints_used = 0 then perform private.award_achievement(a.user_id, 'first_glance'); end if;
    if a.game = 'clues' and a.guesses_count = 0 and a.hints_used = 0 then perform private.award_achievement(a.user_id, 'one_clue'); end if;
    if a.game = 'timeline' and a.guesses_count = 0 then perform private.award_achievement(a.user_id, 'time_keeper'); end if;
    if a.game = 'memory' and a.guesses_count <= 6 and a.hints_used = 0 then perform private.award_achievement(a.user_id, 'perfect_recall'); end if;
    if private.is_v2_game(a.game) and a.time_seconds is not null and a.time_seconds < 30 then
      perform private.award_achievement(a.user_id, 'speed_reader');
    end if;
  end if;
end;
$$;

insert into public.achievements (id, name, description, icon, category, xp_reward, sort_order) values
  ('perfect_recall', 'Perfect Recall', 'Clear Memory with six mismatches or fewer and no hint.', 'cards', 'games', 20, 25)
on conflict (id) do nothing;
update public.achievements set description = 'Name the Hidden Cover with no wrong guesses (retired game).'
where id = 'first_glance';

-- ---------------------------------------------------------------------------
-- State
-- ---------------------------------------------------------------------------
create or replace function private.game_state(p_challenge uuid, p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.daily_challenges;
  a public.game_attempts;
  s public.daily_challenge_solutions;
  v_done boolean;
  v_view jsonb := '{}'::jsonb;
  v_solution jsonb;
  v_payload jsonb;
  v_title text;
  v_clues text[];
  v_i18n jsonb;
  v_shown int;
  v_number int;
  v_layout jsonb;
begin
  select * into c from public.daily_challenges where id = p_challenge;
  if c.id is null then return null; end if;
  select * into a from public.game_attempts where challenge_id = c.id and user_id = p_user;
  select * into s from public.daily_challenge_solutions where challenge_id = c.id;
  v_done := coalesce(a.status in ('won', 'lost'), false);
  v_payload := c.public_payload;
  select count(*) into v_number from public.daily_challenges
  where game = c.game and status in ('published', 'retired') and challenge_date <= c.challenge_date;

  if c.game = 'hangman' then
    v_title := s.answer ->> 'title';
    v_view := jsonb_build_object(
      'mask', private.hangman_mask(v_title, array(select jsonb_array_elements_text(coalesce(a.state -> 'guessed', '[]'))), v_done),
      'guessed', coalesce(a.state -> 'guessed', '[]'::jsonb),
      'misses', coalesce((a.state ->> 'misses')::int, 0),
      'hinted', coalesce((a.state ->> 'hinted')::boolean, false));
    if v_done then v_solution := jsonb_build_object('title', v_title, 'book', private.book_card(s.answer_book_id)); end if;
  elsif c.game = 'cover' then
    v_view := jsonb_build_object(
      'wrong', coalesce(a.state -> 'wrong', '[]'::jsonb),
      'removed', coalesce(a.state -> 'removed', '[]'::jsonb),
      'level', case when v_done then 5 else jsonb_array_length(coalesce(a.state -> 'wrong', '[]'::jsonb)) end);
    if v_done then v_solution := jsonb_build_object('book', private.book_card(s.answer_book_id)); end if;
  elsif c.game = 'clues' then
    v_shown := case when v_done then 5 else greatest(1, coalesce((a.state ->> 'shown')::int, 1)) end;
    select cs.clues, cs.clues_i18n into v_clues, v_i18n from public.clue_sets cs where cs.id = (s.answer ->> 'clue_set_id')::uuid;
    v_view := jsonb_build_object(
      'clues', to_jsonb(v_clues[1:v_shown]),
      -- Translated clues, only as many as are shown, only complete sets.
      'clues_i18n', coalesce((
        select jsonb_object_agg(k, (select jsonb_agg(x order by o) from jsonb_array_elements(v) with ordinality t(x, o) where o <= v_shown))
        from jsonb_each(coalesce(v_i18n, '{}'::jsonb)) e(k, v)
        where jsonb_typeof(v) = 'array' and jsonb_array_length(v) = 5), '{}'::jsonb),
      'misses', coalesce((select jsonb_agg(private.card_no_cover(x::uuid))
                          from jsonb_array_elements_text(coalesce(a.state -> 'misses', '[]')) x), '[]'::jsonb));
    if v_payload ? 'candidates' then
      -- Local titles are added on read, so the importer helps days already scheduled.
      v_payload := jsonb_set(v_payload, '{candidates}', coalesce((
        select jsonb_agg(x || jsonb_build_object('titles', private.book_titles_safe((x ->> 'id')::uuid)) order by o)
        from jsonb_array_elements(v_payload -> 'candidates') with ordinality t(x, o)), '[]'::jsonb));
    end if;
    if v_done then v_solution := jsonb_build_object('book', private.game_card(s.answer_book_id)); end if;
  elsif c.game = 'timeline' then
    v_view := jsonb_build_object(
      'locked', coalesce(a.state -> 'locked', '[null, null, null, null, null]'::jsonb),
      'last', a.state -> 'last');
    if v_done then
      v_solution := jsonb_build_object('order', (
        select jsonb_agg(private.book_card(x::uuid) order by o)
        from jsonb_array_elements_text(s.answer -> 'order') with ordinality t(x, o)));
    end if;
  elsif c.game = 'memory' then
    v_layout := private.memory_layout(s.answer, p_user);
    v_view := jsonb_build_object(
      'cards', jsonb_array_length(v_layout),
      -- Only cards this reader has already seen face up.
      'open', case when a.state ? 'open' and jsonb_typeof(a.state -> 'open') = 'number'
                then jsonb_build_object('index', (a.state ->> 'open')::int,
                                        'face', private.memory_face(v_layout -> (a.state ->> 'open')::int)) end,
      'found', coalesce((select jsonb_agg(jsonb_build_object('index', i::int, 'face', private.memory_face(v_layout -> i::int)) order by o)
                         from jsonb_array_elements_text(coalesce(a.state -> 'found', '[]')) with ordinality t(i, o)), '[]'::jsonb),
      'hint', coalesce((select jsonb_agg(jsonb_build_object('index', i::int, 'face', private.memory_face(v_layout -> i::int)) order by o)
                        from jsonb_array_elements_text(coalesce(a.state -> 'hint', '[]')) with ordinality t(i, o)), '[]'::jsonb),
      'moves', coalesce((a.state ->> 'moves')::int, 0),
      'mismatches', coalesce((a.state ->> 'mismatches')::int, 0),
      -- Mismatches made before each pair was found, in the order found (for the share text).
      'found_after', coalesce(a.state -> 'found_after', '[]'::jsonb));
    if v_done then
      v_solution := jsonb_build_object('books', (
        select jsonb_agg(private.game_card(x::uuid) order by o)
        from jsonb_array_elements_text(s.answer -> 'books') with ordinality t(x, o)));
    end if;
  end if;

  return jsonb_build_object(
    'id', c.id,
    'game', c.game,
    'number', v_number,
    'challenge_date', c.challenge_date,
    'payload', v_payload,
    'attempt', case when a.id is null then null else jsonb_build_object(
      'status', a.status,
      'started_at', a.started_at,
      'completed_at', a.completed_at,
      'penalty_seconds', a.penalty_seconds,
      'time_seconds', a.time_seconds,
      'misses', a.guesses_count,
      'hints_used', a.hints_used,
      'xp_awarded', a.xp_awarded
    ) end,
    'view', v_view,
    'solution', v_solution
  );
end;
$$;

create or replace function private.book_titles_safe(p_book uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(private.game_card(p_book) -> 'titles', '{}'::jsonb)
$$;

create or replace function public.get_today_games()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  return coalesce((
    select jsonb_agg(private.game_state(c.id, auth.uid()) order by
      case c.game when 'hangman' then 1 when 'memory' then 2 when 'cover' then 2 when 'clues' then 3 else 4 end)
    from public.daily_challenges c
    where c.challenge_date = public.utc_today() and c.status = 'published' and private.is_v2_game(c.game)
  ), '[]'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------------
-- Memory: play
-- ---------------------------------------------------------------------------
-- Turn one card. p_index null only checks the clock (finishes a game past
-- its time cap). Returns the game state plus "flip": {index, face, matched, pair}.
create or replace function public.memory_flip(p_challenge uuid, p_index int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  a public.game_attempts;
  c public.daily_challenges;
  s public.daily_challenge_solutions;
  v_layout jsonb;
  v_n int;
  v_found jsonb;
  v_open int;
  v_moves int;
  v_mismatches int;
  v_flips int;
  v_matched boolean := null;
  v_pair jsonb := null;
  v_cap int;
  v_free int;
  v_pen int;
begin
  a := private.open_attempt_v2(p_challenge, 'memory');
  if a.status <> 'in_progress' then return private.game_state(p_challenge, auth.uid()); end if;
  select * into c from public.daily_challenges where id = p_challenge;
  select * into s from public.daily_challenge_solutions where challenge_id = p_challenge;
  v_cap := coalesce((c.public_payload ->> 'time_cap')::int, 600);

  -- Over time: the game is lost, whatever the flip.
  if ceil(extract(epoch from now() - a.started_at))::int + a.penalty_seconds >= v_cap then
    perform private.finish_v2(a.id, 'lost');
    return private.game_state(p_challenge, auth.uid());
  end if;
  if p_index is null then return private.game_state(p_challenge, auth.uid()); end if;

  v_layout := private.memory_layout(s.answer, auth.uid());
  v_n := jsonb_array_length(v_layout);
  if p_index < 0 or p_index >= v_n then raise exception 'invalid_index' using errcode = '22023'; end if;
  v_found := coalesce(a.state -> 'found', '[]'::jsonb);
  if v_found @> to_jsonb(p_index) then raise exception 'already_found' using errcode = '22023'; end if;

  v_flips := coalesce((a.state ->> 'flips')::int, 0);
  -- A real game needs well under 100 flips; this only stops scripted floods.
  if v_flips >= 400 then raise exception 'rate_limited' using errcode = 'P0429'; end if;
  v_open := case when jsonb_typeof(a.state -> 'open') = 'number' then (a.state ->> 'open')::int end;
  if v_open = p_index then
    return private.game_state(p_challenge, auth.uid())
      || jsonb_build_object('flip', jsonb_build_object('index', p_index, 'face', private.memory_face(v_layout -> p_index), 'matched', null, 'pair', null));
  end if;

  v_moves := coalesce((a.state ->> 'moves')::int, 0);
  v_mismatches := coalesce((a.state ->> 'mismatches')::int, 0);

  if v_open is null then
    update public.game_attempts
    set state = state || jsonb_build_object('open', p_index, 'flips', v_flips + 1)
    where id = a.id;
  else
    v_moves := v_moves + 1;
    v_pair := jsonb_build_array(v_open, p_index);
    v_matched := (v_layout -> v_open ->> 'b') = (v_layout -> p_index ->> 'b');
    if v_matched then
      v_found := v_found || v_pair;
      update public.game_attempts
      set state = (state - 'open') || jsonb_build_object(
            'found', v_found, 'moves', v_moves, 'flips', v_flips + 1,
            'found_after', coalesce(state -> 'found_after', '[]'::jsonb) || to_jsonb(v_mismatches))
      where id = a.id;
    else
      v_mismatches := v_mismatches + 1;
      v_free := coalesce((c.public_payload ->> 'mismatch_free')::int, 8);
      v_pen := case when v_mismatches > v_free then coalesce((c.public_payload ->> 'mismatch_penalty')::int, 2) else 0 end;
      update public.game_attempts
      set state = (state - 'open') || jsonb_build_object(
            'moves', v_moves, 'mismatches', v_mismatches, 'flips', v_flips + 1),
          guesses_count = v_mismatches,
          penalty_seconds = penalty_seconds + v_pen
      where id = a.id;
    end if;
    if v_matched and jsonb_array_length(v_found) >= v_n then
      perform private.finish_v2(a.id, 'won');
    end if;
  end if;

  return private.game_state(p_challenge, auth.uid())
    || jsonb_build_object('flip', jsonb_build_object(
         'index', p_index, 'face', private.memory_face(v_layout -> p_index), 'matched', v_matched, 'pair', v_pair));
end;
$$;

-- ---------------------------------------------------------------------------
-- Clues: guesses only from the day's candidates
-- ---------------------------------------------------------------------------
create or replace function public.clues_guess(p_challenge uuid, p_book uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  a public.game_attempts;
  c public.daily_challenges;
  v_answer uuid;
  v_misses jsonb;
  v_hit boolean;
begin
  a := private.open_attempt_v2(p_challenge, 'clues');
  if a.status <> 'in_progress' then return private.game_state(p_challenge, auth.uid()); end if;
  select * into c from public.daily_challenges where id = p_challenge;
  if c.public_payload ? 'candidates' then
    if not exists (select 1 from jsonb_array_elements(c.public_payload -> 'candidates') o where o ->> 'id' = p_book::text) then
      raise exception 'invalid_option' using errcode = '22023';
    end if;
  elsif not exists (select 1 from public.books where id = p_book) then
    -- Days scheduled before candidates existed: any catalogue book.
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  v_misses := coalesce(a.state -> 'misses', '[]'::jsonb);
  if v_misses ? p_book::text then return private.game_state(p_challenge, auth.uid()); end if;
  select answer_book_id into v_answer from public.daily_challenge_solutions where challenge_id = p_challenge;
  -- Another catalogue record of the same work also counts.
  v_hit := private.same_work(p_book, v_answer);

  if v_hit then
    perform private.finish_v2(a.id, 'won');
  else
    v_misses := v_misses || to_jsonb(p_book::text);
    update public.game_attempts
    set state = state || jsonb_build_object('misses', v_misses,
                  'shown', least(5, greatest(1, coalesce((state ->> 'shown')::int, 1)) + 1)),
        guesses_count = guesses_count + 1, penalty_seconds = penalty_seconds + 10
    where id = a.id;
    if jsonb_array_length(v_misses) >= 5 then perform private.finish_v2(a.id, 'lost'); end if;
  end if;
  return private.game_state(p_challenge, auth.uid());
end;
$$;

-- ---------------------------------------------------------------------------
-- Hints (adds Memory: briefly shows one unfound pair, once, +hint_penalty s)
-- ---------------------------------------------------------------------------
create or replace function public.game_hint(p_challenge uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  a public.game_attempts;
  c public.daily_challenges;
  s public.daily_challenge_solutions;
  v_guessed text[];
  v_letter text;
  v_removed jsonb;
  v_shown int;
  v_locked jsonb;
  v_answer uuid[];
  v_layout jsonb;
  v_hint jsonb;
  i int;
begin
  a := private.open_attempt_v2(p_challenge);
  if a.status <> 'in_progress' then return private.game_state(p_challenge, auth.uid()); end if;
  select * into c from public.daily_challenges where id = p_challenge;
  select * into s from public.daily_challenge_solutions where challenge_id = p_challenge;

  if c.game = 'hangman' then
    if coalesce((a.state ->> 'hinted')::boolean, false) then return private.game_state(p_challenge, auth.uid()); end if;
    v_guessed := array(select jsonb_array_elements_text(coalesce(a.state -> 'guessed', '[]')));
    select l into v_letter from regexp_split_to_table(private.fold(s.answer ->> 'title'), '') with ordinality t(l, o)
    where l ~ '^[A-Z]$' and not (l = any (v_guessed)) order by o limit 1;
    if v_letter is null then return private.game_state(p_challenge, auth.uid()); end if;
    v_guessed := v_guessed || v_letter;
    update public.game_attempts
    set state = state || jsonb_build_object('guessed', to_jsonb(v_guessed), 'hinted', true),
        hints_used = hints_used + 1, penalty_seconds = penalty_seconds + 10
    where id = a.id;
    if private.hangman_letters(s.answer ->> 'title') <@ v_guessed then perform private.finish_v2(a.id, 'won'); end if;

  elsif c.game = 'cover' then
    if a.hints_used > 0 then return private.game_state(p_challenge, auth.uid()); end if;
    select coalesce(jsonb_agg(to_jsonb(x.id)), '[]'::jsonb) into v_removed from (
      select o ->> 'id' as id from jsonb_array_elements(c.public_payload -> 'options') o
      where (o ->> 'id')::uuid <> s.answer_book_id
        and not coalesce(a.state -> 'wrong', '[]'::jsonb) ? (o ->> 'id')
      order by md5((o ->> 'id') || a.user_id::text) limit 2) x;
    update public.game_attempts
    set state = state || jsonb_build_object('removed', v_removed),
        hints_used = hints_used + 1, penalty_seconds = penalty_seconds + 10
    where id = a.id;

  elsif c.game = 'clues' then
    v_shown := greatest(1, coalesce((a.state ->> 'shown')::int, 1));
    if v_shown >= 5 then return private.game_state(p_challenge, auth.uid()); end if;
    update public.game_attempts
    set state = state || jsonb_build_object('shown', v_shown + 1),
        hints_used = hints_used + 1, penalty_seconds = penalty_seconds + 10
    where id = a.id;

  elsif c.game = 'timeline' then
    if a.hints_used > 0 then return private.game_state(p_challenge, auth.uid()); end if;
    v_answer := array(select jsonb_array_elements_text(s.answer -> 'order')::uuid);
    v_locked := coalesce(a.state -> 'locked', '[null, null, null, null, null]'::jsonb);
    for i in 0..4 loop
      if v_locked -> i = 'null'::jsonb then
        v_locked := jsonb_set(v_locked, array[i::text], to_jsonb(v_answer[i + 1]::text));
        exit;
      end if;
    end loop;
    update public.game_attempts
    set state = state || jsonb_build_object('locked', v_locked),
        hints_used = hints_used + 1, penalty_seconds = penalty_seconds + 10
    where id = a.id;

  elsif c.game = 'memory' then
    if a.hints_used > 0 then return private.game_state(p_challenge, auth.uid()); end if;
    v_layout := private.memory_layout(s.answer, a.user_id);
    -- One pair not found yet (not the open card's pair, so the hint is new information when possible).
    select jsonb_agg(x.i order by x.i) into v_hint from (
      select (t.o - 1)::int as i, t.e ->> 'b' as b
      from jsonb_array_elements(v_layout) with ordinality t(e, o)
    ) x
    where x.b = (
      select y.e ->> 'b' from jsonb_array_elements(v_layout) with ordinality y(e, o)
      where not coalesce(a.state -> 'found', '[]'::jsonb) @> to_jsonb((y.o - 1)::int)
      order by coalesce(jsonb_typeof(a.state -> 'open') = 'number' and (y.o - 1)::int = (a.state ->> 'open')::int, false),
               md5((y.e ->> 'b') || a.user_id::text)
      limit 1);
    if v_hint is null then return private.game_state(p_challenge, auth.uid()); end if;
    update public.game_attempts
    set state = state || jsonb_build_object('hint', v_hint),
        hints_used = hints_used + 1,
        penalty_seconds = penalty_seconds + coalesce((c.public_payload ->> 'hint_penalty')::int, 10)
    where id = a.id;
  end if;
  return private.game_state(p_challenge, auth.uid());
end;
$$;

-- ---------------------------------------------------------------------------
-- Scheduling: Memory instead of Hidden cover; Clues with candidates
-- ---------------------------------------------------------------------------
create or replace function private.schedule_games_v2(p_from date, p_days int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date;
  v_created int := 0;
  v_book public.books;
  v_challenge uuid;
  v_clue_set uuid;
  v_book_id uuid;
  v_ids uuid[];
begin
  for v_day in select generate_series(p_from, p_from + p_days - 1, interval '1 day')::date loop
    -- Hangman: curated titles with 4 to 22 letters.
    if not exists (select 1 from public.daily_challenges where game = 'hangman' and challenge_date = v_day) then
      select b.* into v_book from public.books b
      where b.is_curated
        and char_length(regexp_replace(private.fold(b.title), '[^A-Z]', '', 'g')) between 4 and 22
      order by private.last_used(b.id, 'hangman') nulls first, md5(b.id::text || 'hangman')
      limit 1;
      if v_book.id is not null then
        insert into public.daily_challenges (game, challenge_date, difficulty, status, public_payload)
        values ('hangman', v_day, 2, 'published', jsonb_build_object(
          'mask', private.hangman_mask(v_book.title, '{}'),
          'max_misses', 6,
          'year', v_book.first_published_year,
          'genre', (select g.name from public.genres g where g.id = v_book.primary_genre_id)))
        returning id into v_challenge;
        insert into public.daily_challenge_solutions (challenge_id, answer_book_id, answer)
        values (v_challenge, v_book.id, jsonb_build_object('title', v_book.title));
        v_created := v_created + 1;
      end if;
    end if;

    -- Memory (Hidden cover is no longer scheduled; a day that already has one keeps it).
    if not exists (select 1 from public.daily_challenges where game in ('memory', 'cover') and challenge_date = v_day) then
      if private.schedule_memory(v_day) is not null then v_created := v_created + 1; end if;
    end if;

    -- Clues: only validated clue sets, with the day's candidate list.
    if not exists (select 1 from public.daily_challenges where game = 'clues' and challenge_date = v_day) then
      v_clue_set := null;
      select cs.id, cs.book_id into v_clue_set, v_book_id
      from public.clue_sets cs
      where cs.validated_at is not null
      order by private.last_used(cs.book_id, 'clues') nulls first, md5(cs.book_id::text || 'clues')
      limit 1;
      if v_clue_set is not null then
        insert into public.daily_challenges (game, challenge_date, difficulty, status, public_payload)
        values ('clues', v_day, 2, 'published', jsonb_build_object(
          'total_clues', 5, 'max_misses', 5, 'candidates', private.clue_candidates(v_book_id, v_day)))
        returning id into v_challenge;
        insert into public.daily_challenge_solutions (challenge_id, answer_book_id, answer)
        values (v_challenge, v_book_id, jsonb_build_object('clue_set_id', v_clue_set));
        v_created := v_created + 1;
      end if;
    end if;

    -- Timeline: five curated books with distinct publication years.
    if not exists (select 1 from public.daily_challenges where game = 'timeline' and challenge_date = v_day) then
      select array_agg(y.id order by y.first_published_year, y.title) into v_ids from (
        select * from (
          select distinct on (b.first_published_year) b.id, b.first_published_year, b.title
          from public.books b where b.is_curated and b.first_published_year is not null
          order by b.first_published_year, md5(b.id::text || v_day::text)
        ) d order by md5(d.id::text || v_day::text || 'timeline') limit 5
      ) y;
      if cardinality(v_ids) = 5 then
        insert into public.daily_challenges (game, challenge_date, difficulty, status, public_payload)
        values ('timeline', v_day, 2, 'published', jsonb_build_object(
          'books', (select jsonb_agg(private.book_card(x) - 'first_published_year' order by md5(x::text || 'shuffle'))
                    from unnest(v_ids) x)))
        returning id into v_challenge;
        insert into public.daily_challenge_solutions (challenge_id, answer)
        values (v_challenge, jsonb_build_object('order', to_jsonb(v_ids)));
        v_created := v_created + 1;
      end if;
    end if;
  end loop;
  return v_created;
end;
$$;

-- ---------------------------------------------------------------------------
-- Switch-over (from the next UTC day; today is untouched)
-- ---------------------------------------------------------------------------
-- Future Hidden cover days cannot have attempts (only today's game can be
-- played). Remove them so the weekly board never counts them, and give the
-- days to Memory. The guard keeps any row that somehow has an attempt.
delete from public.daily_challenges c
where c.game = 'cover' and c.challenge_date > public.utc_today()
  and not exists (select 1 from public.game_attempts a where a.challenge_id = c.id);

-- Future Clues days get their candidate list.
update public.daily_challenges c
set public_payload = c.public_payload || jsonb_build_object('candidates', private.clue_candidates(s.answer_book_id, c.challenge_date))
from public.daily_challenge_solutions s
where s.challenge_id = c.id and c.game = 'clues' and c.challenge_date > public.utc_today()
  and not (c.public_payload ? 'candidates');

select private.schedule_games_v2(public.utc_today() + 1, 14);

-- ---------------------------------------------------------------------------
-- Clue fixes flagged by scripts/validate-clues.mjs (a title word, or too short)
-- ---------------------------------------------------------------------------
create or replace function pg_temp.fix_clues(p_title text, p_clues text[]) returns void language sql as $$
  update public.clue_sets cs set clues = p_clues
  from public.books b where b.id = cs.book_id and b.is_curated and b.title = p_title
$$;
select pg_temp.fix_clues('Alice''s Adventures in Wonderland', array['Published in 1865', 'A children''s fantasy written by an Oxford mathematician', 'A bored girl follows a hurried white rabbit', 'She attends a mad tea party and plays croquet with flamingos', 'She meets the Cheshire Cat and the Queen of Hearts']);
select pg_temp.fix_clues('Animal Farm', array['Published in 1945', 'A political allegory written as a fable', 'The creatures of an English homestead overthrow their human owner', '"All animals are equal, but some animals are more equal than others"', 'The pigs Napoleon and Snowball']);
select pg_temp.fix_clues('The Old Man and the Sea', array['Published in 1952', 'A short novel that helped its author win the Nobel Prize', 'An ageing Cuban fisherman has gone 84 days without a catch', 'He battles a giant marlin for days in the Gulf Stream', 'His name is Santiago']);
select pg_temp.fix_clues('One Hundred Years of Solitude', array['Published in 1967', 'Magical realism from Colombia', 'Seven generations of a single family', 'The town of Macondo, founded in a swamp', 'The Buendía family']);
select pg_temp.fix_clues('To Kill a Mockingbird', array['Published in 1960', 'A novel of the American South', 'It is narrated by a girl nicknamed Scout', 'Her father defends a Black man falsely accused of a crime', 'The lawyer Atticus Finch and the recluse Boo Radley']);
select pg_temp.fix_clues('The Alchemist', array['Published in 1988, originally in Portuguese', 'A philosophical fable', 'A shepherd boy dreams of treasure near the Egyptian pyramids', '"When you want something, all the universe conspires in helping you"', 'Santiago crosses the desert to find his Personal Legend']);

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
revoke execute on function public.memory_flip(uuid, int) from public, anon;
grant execute on function public.memory_flip(uuid, int) to authenticated;
do $$
declare
  f text;
begin
  foreach f in array array[
    'public.get_today_games()', 'public.clues_guess(uuid, uuid)', 'public.game_hint(uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  -- Private helpers are never called by readers directly.
  foreach f in array array[
    'private.series_key(text)', 'private.title_stem(text)', 'private.book_popularity(uuid)', 'private.game_card(uuid)',
    'private.same_work(uuid, uuid)', 'private.clue_candidates(uuid, date, int)', 'private.memory_last_used(uuid)',
    'private.memory_layout(jsonb, uuid)', 'private.memory_face(jsonb)', 'private.memory_books(date)',
    'private.schedule_memory(date)', 'private.set_memory_pair_type(text, date)', 'private.book_titles_safe(uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
end;
$$;
