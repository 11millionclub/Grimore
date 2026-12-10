-- GriMore — Memory and Clues verification (migrations 0050–0052)
--
-- Runs inside a transaction that is rolled back: it creates throwaway
-- readers, builds today's Memory and Clues days if needed, plays them through
-- the `authenticated` role with JWT claims (as PostgREST does) and asserts
-- the server rules. Nothing is left behind.
--
--   psql "$DATABASE_URL" -f supabase/tests/games_memory_clues.sql
--
-- Any failed assertion aborts with "ASSERTION FAILED: ...".

begin;

create or replace function pg_temp.act_as(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

create or replace function pg_temp.act_as_admin() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
end $$;

create or replace function pg_temp.check(p_ok boolean, p_label text) returns void language plpgsql as $$
begin
  if not coalesce(p_ok, false) then raise exception 'ASSERTION FAILED: %', p_label; end if;
  raise notice 'ok  %', p_label;
end $$;

-- Every card index the response mentions (open, found, hint, flip).
create or replace function pg_temp.indices(p jsonb) returns int[] language sql as $$
  select coalesce(array_agg(distinct (m[1])::int), '{}') from regexp_matches(p::text, '"index": ([0-9]+)', 'g') m
$$;

-- Card indices of each book on the board (reads the solution: admin only).
create or replace function pg_temp.pairs(p_challenge uuid) returns table (b text, i int, j int) language sql as $$
  select e ->> 'b', min((o - 1)::int), max((o - 1)::int)
  from public.daily_challenge_solutions s, jsonb_array_elements(s.answer -> 'layout') with ordinality t(e, o)
  where s.challenge_id = p_challenge group by e ->> 'b' order by 2
$$;

do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  v_mem uuid;
  v_clues uuid;
  v_answer uuid;
  v_state jsonb;
  v_failed boolean;
  v_pairs record;
  v_first record;
  v_second record;
  v_seen int[] := '{}';
  v_n int := 0;
  v_attempt uuid;
  v_season int;
  v_outside uuid;
  v_distractor uuid;
begin
  -- --------------------------------------------------------------- fixtures
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  values
    (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mem-a-' || a || '@test.invalid', '{"username":"mem_test_a","display_name":"Reader A"}', now(), now()),
    (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mem-b-' || b || '@test.invalid', '{"username":"mem_test_b","display_name":"Reader B"}', now(), now());

  -- A House and a running season, so House points are written.
  select id into v_season from public.house_seasons where now() >= starts_at and now() < ends_at limit 1;
  if v_season is null then
    insert into public.house_seasons (name, starts_at, ends_at) values ('Test season', now() - interval '1 day', now() + interval '30 days')
    returning id into v_season;
  end if;
  perform set_config('grimore.house_rpc', 'on', true);
  update public.profiles set house_id = (select id from public.houses order by sort_order limit 1) where id in (a, b);
  perform set_config('grimore.house_rpc', '', true);

  -- Today's Memory day (built here if the schedule has none yet).
  update public.books set cover_url = 'https://covers.openlibrary.org/b/id/' || abs(hashtext(id::text)) || '-L.jpg'
  where is_curated and cover_url is null;
  select id into v_mem from public.daily_challenges where game = 'memory' and challenge_date = public.utc_today();
  if v_mem is null then v_mem := private.schedule_memory(public.utc_today()); end if;
  perform pg_temp.check(v_mem is not null, 'a Memory day can be built from the catalogue');
  perform pg_temp.check((select jsonb_array_length(answer -> 'layout') from public.daily_challenge_solutions where challenge_id = v_mem) = 16,
                        'the board has 16 cards');
  perform pg_temp.check((select count(*) from pg_temp.pairs(v_mem)) = 8, 'the board has 8 pairs');
  perform pg_temp.check(not ((select public_payload from public.daily_challenges where id = v_mem) ? 'layout')
                        and jsonb_array_length((select public_payload -> 'covers' from public.daily_challenges where id = v_mem)) = 8,
                        'the public payload has the 8 covers and no layout');

  -- ---------------------------------------------------------- permissions
  execute 'set local role anon';
  v_failed := false;
  begin
    perform public.memory_flip(v_mem, 0);
  exception when insufficient_privilege then v_failed := true;
  end;
  perform pg_temp.check(v_failed, 'signed-out clients cannot call memory_flip');
  execute 'reset role';

  perform pg_temp.act_as(a);
  v_failed := false;
  begin
    perform 1 from public.daily_challenge_solutions limit 1;
  exception when insufficient_privilege then v_failed := true;
  end;
  perform pg_temp.check(v_failed, 'readers cannot read the board layout');

  -- ------------------------------------------------------------- bad flips
  v_state := public.start_game(v_mem);
  perform pg_temp.check(v_state -> 'view' -> 'found' = '[]'::jsonb and v_state -> 'view' -> 'open' = 'null'::jsonb,
                        'a new game shows no face');
  foreach v_n in array array[-1, 16, 99] loop
    v_failed := false;
    begin
      perform public.memory_flip(v_mem, v_n);
    exception when sqlstate '22023' then v_failed := true;
    end;
    perform pg_temp.check(v_failed, 'index ' || v_n || ' is rejected');
  end loop;

  -- ------------------------------------------------- only flipped faces show
  perform pg_temp.act_as_admin();
  create temp table mem_pairs on commit drop as select * from pg_temp.pairs(v_mem);
  grant select on mem_pairs to authenticated;
  select * into v_first from mem_pairs order by i limit 1;
  select * into v_second from mem_pairs order by i offset 1 limit 1;
  perform pg_temp.act_as(a);

  v_state := public.memory_flip(v_mem, v_first.i);
  v_seen := v_seen || v_first.i;
  perform pg_temp.check(pg_temp.indices(v_state) <@ v_seen, 'first flip reveals only that card');
  perform pg_temp.check((v_state -> 'view' -> 'open' ->> 'index')::int = v_first.i and v_state -> 'flip' -> 'face' ? 'kind',
                        'the flipped card is open, with its face');
  perform pg_temp.check(not (v_state::text like '%"layout"%') and v_state -> 'solution' = 'null'::jsonb, 'no layout or solution in play');

  -- A mismatch: first card of pair 1, then first card of pair 2.
  v_state := public.memory_flip(v_mem, v_second.i);
  v_seen := v_seen || v_second.i;
  perform pg_temp.check(pg_temp.indices(v_state) <@ v_seen, 'second flip reveals only the two flipped cards');
  perform pg_temp.check((v_state -> 'flip' ->> 'matched')::boolean = false and v_state -> 'view' -> 'open' = 'null'::jsonb
                        and (v_state -> 'view' ->> 'mismatches')::int = 1 and (v_state -> 'view' ->> 'moves')::int = 1,
                        'a mismatch turns both cards back and counts');
  perform pg_temp.check((v_state -> 'attempt' ->> 'penalty_seconds')::int = 0, 'the first mismatches are free');
  perform pg_temp.check(not ((select state from public.game_attempts where challenge_id = v_mem and user_id = a) ? 'layout'),
                        'the reader''s own attempt row holds no layout');

  -- A match.
  perform public.memory_flip(v_mem, v_first.i);
  v_state := public.memory_flip(v_mem, v_first.j);
  v_seen := v_seen || v_first.j;
  perform pg_temp.check((v_state -> 'flip' ->> 'matched')::boolean and jsonb_array_length(v_state -> 'view' -> 'found') = 2,
                        'a match stays face up');
  perform pg_temp.check(pg_temp.indices(v_state) <@ v_seen, 'still nothing unflipped is revealed');

  v_failed := false;
  begin
    perform public.memory_flip(v_mem, v_first.j);
  exception when sqlstate '22023' then v_failed := true;
  end;
  perform pg_temp.check(v_failed, 'a found card cannot be flipped again');

  -- ------------------------------------------ cannot finish without every pair
  perform pg_temp.act_as_admin();
  -- More than 3 s of play, so the win earns solve points (not "flagged").
  update public.game_attempts set started_at = now() - interval '90 seconds' where challenge_id = v_mem and user_id = a;
  perform pg_temp.act_as(a);
  v_n := 0;
  for v_pairs in select * from mem_pairs order by i loop
    continue when v_pairs.i = v_first.i;
    v_n := v_n + 1;
    if v_n < 7 then
      perform public.memory_flip(v_mem, v_pairs.i);
      v_state := public.memory_flip(v_mem, v_pairs.j);
      perform pg_temp.check(v_state -> 'attempt' ->> 'status' = 'in_progress', 'not finished with ' || (v_n + 1) || ' of 8 pairs');
    else
      perform public.memory_flip(v_mem, v_pairs.i);
      v_state := public.memory_flip(v_mem, v_pairs.j);
    end if;
  end loop;
  perform pg_temp.check(v_state -> 'attempt' ->> 'status' = 'won', 'the eighth pair wins');
  perform pg_temp.check(jsonb_array_length(v_state -> 'solution' -> 'books') = 8, 'the result lists the 8 books');
  perform pg_temp.check((v_state -> 'attempt' ->> 'time_seconds')::int >= 90, 'time is measured by the server');

  -- Points once.
  v_state := public.memory_flip(v_mem, 0);
  perform public.game_hint(v_mem);
  perform pg_temp.act_as_admin();
  select id into v_attempt from public.game_attempts where challenge_id = v_mem and user_id = a;
  perform pg_temp.check((select count(*) from public.xp_transactions where user_id = a and source_type = 'game' and source_key = v_mem::text) = 1,
                        'XP is awarded once');
  perform pg_temp.check((select count(*) from public.house_points where source_id = v_attempt::text and action = 'play') = 1
                        and (select count(*) from public.house_points where source_id = v_attempt::text and action = 'solve') = 1,
                        'House play and solve points are awarded once');
  perform pg_temp.check((select games_completed from public.daily_activity where user_id = a and activity_date = public.utc_today()) = 1,
                        'the day counts the game once');
  perform pg_temp.check((select played from public.user_game_statistics where user_id = a and game = 'memory') = 1,
                        'Memory statistics count one game');
  perform pg_temp.check((select hints_used from public.game_attempts where id = v_attempt) = 0, 'no hint after the end');

  -- ------------------------------------------------ penalties, hint, time cap
  perform pg_temp.act_as(b);
  perform public.start_game(v_mem);
  -- Ten mismatches: pair 1's first card against pair 2's first card.
  for v_n in 1..10 loop
    perform public.memory_flip(v_mem, v_first.i);
    v_state := public.memory_flip(v_mem, v_second.i);
  end loop;
  perform pg_temp.check((v_state -> 'attempt' ->> 'penalty_seconds')::int = 4, 'mismatches 9 and 10 add 2 s each');
  v_state := public.game_hint(v_mem);
  perform pg_temp.check(jsonb_array_length(v_state -> 'view' -> 'hint') = 2 and (v_state -> 'attempt' ->> 'penalty_seconds')::int = 14,
                        'the hint shows one pair for 10 s');
  perform pg_temp.check((select count(distinct e -> 'face' ->> 'title') from jsonb_array_elements(v_state -> 'view' -> 'hint') e) = 1,
                        'the hint is a real pair');
  v_state := public.game_hint(v_mem);
  perform pg_temp.check((v_state -> 'attempt' ->> 'penalty_seconds')::int = 14, 'only one hint');

  perform pg_temp.act_as_admin();
  update public.game_attempts set started_at = now() - interval '11 minutes' where challenge_id = v_mem and user_id = b;
  perform pg_temp.act_as(b);
  v_state := public.memory_flip(v_mem, null);
  perform pg_temp.check(v_state -> 'attempt' ->> 'status' = 'lost', 'past 10 minutes the game is lost');
  perform pg_temp.check(v_state -> 'solution' -> 'books' is not null, 'a lost game shows the books');

  -- ------------------------------------------------------------------ Clues
  perform pg_temp.act_as_admin();
  select c.id, s.answer_book_id into v_clues, v_answer
  from public.daily_challenges c join public.daily_challenge_solutions s on s.challenge_id = c.id
  where c.game = 'clues' and c.challenge_date = public.utc_today();
  if v_clues is null then
    perform private.schedule_games_v2(public.utc_today(), 1);
    select c.id, s.answer_book_id into v_clues, v_answer
    from public.daily_challenges c join public.daily_challenge_solutions s on s.challenge_id = c.id
    where c.game = 'clues' and c.challenge_date = public.utc_today();
  end if;
  perform pg_temp.check(v_clues is not null, 'there is a Clues day');
  update public.daily_challenges set public_payload = public_payload || jsonb_build_object('candidates', private.clue_candidates(v_answer, challenge_date))
  where id = v_clues and not (public_payload ? 'candidates');
  perform pg_temp.check(jsonb_array_length((select public_payload -> 'candidates' from public.daily_challenges where id = v_clues)) >= 50,
                        'at least 50 candidates');
  perform pg_temp.check((select count(*) from public.daily_challenges c, jsonb_array_elements(c.public_payload -> 'candidates') x
                         where c.id = v_clues and x ->> 'id' = v_answer::text) = 1, 'the answer is one candidate');
  perform pg_temp.check((select count(*) from public.daily_challenges c, jsonb_array_elements(c.public_payload -> 'candidates') x
                         where c.id = v_clues and private.same_work((x ->> 'id')::uuid, v_answer)) = 1, 'no other record of the same work');
  perform pg_temp.check(not exists (select 1 from public.daily_challenges c, jsonb_array_elements(c.public_payload -> 'candidates') x
                         where c.id = v_clues and (x ? 'is_answer' or x ? 'answer')), 'the answer is never marked');
  -- A book outside the list (a book of the catalogue that is not a candidate).
  select b2.id into v_outside from public.books b2
  where not exists (select 1 from public.daily_challenges c, jsonb_array_elements(c.public_payload -> 'candidates') x
                    where c.id = v_clues and x ->> 'id' = b2.id::text) limit 1;
  if v_outside is null then
    insert into public.books (title, is_curated) values ('A book nobody lists', false) returning id into v_outside;
  end if;
  select (x ->> 'id')::uuid into v_distractor from public.daily_challenges c, jsonb_array_elements(c.public_payload -> 'candidates') x
  where c.id = v_clues and x ->> 'id' <> v_answer::text limit 1;

  perform pg_temp.act_as(a);
  perform public.start_game(v_clues);
  v_failed := false;
  begin
    perform public.clues_guess(v_clues, v_outside);
  exception when sqlstate '22023' then v_failed := true;
  end;
  perform pg_temp.check(v_failed, 'a book outside the candidate list is rejected');
  v_state := public.clues_guess(v_clues, v_distractor);
  perform pg_temp.check((v_state -> 'attempt' ->> 'misses')::int = 1 and jsonb_array_length(v_state -> 'view' -> 'misses') = 1
                        and jsonb_array_length(v_state -> 'view' -> 'clues') = 2, 'a wrong candidate is a miss and shows the next clue');
  perform pg_temp.check(v_state -> 'payload' -> 'candidates' -> 0 ? 'titles', 'candidates carry local titles');
  v_state := public.clues_guess(v_clues, v_distractor);
  perform pg_temp.check((v_state -> 'attempt' ->> 'misses')::int = 1, 'the same wrong book is not counted twice');
  v_state := public.clues_guess(v_clues, v_answer);
  perform pg_temp.check(v_state -> 'attempt' ->> 'status' = 'won', 'the answer wins');
  perform pg_temp.act_as_admin();

  -- ------------------------------------------------------- local titles (0050)
  insert into public.book_titles (book_id, lang, title, source) values (v_answer, 'pt', 'Título Português de Teste', 'manual');
  perform pg_temp.act_as(a);
  perform pg_temp.check(exists (select 1 from public.search_catalogue('titulo portugues de teste') s where s.id = v_answer),
                        'search finds a book by its local title, accent-insensitive');
  v_failed := false;
  begin
    insert into public.book_titles (book_id, lang, title, source) values (v_answer, 'es', 'x', 'manual');
  exception when insufficient_privilege then v_failed := true;
  end;
  perform pg_temp.check(v_failed, 'readers cannot write local titles');
  perform pg_temp.act_as_admin();

  raise notice 'ALL MEMORY AND CLUES CHECKS PASSED';
end $$;

rollback;
