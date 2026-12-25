-- Regression tests for migration 055. Run on a database with every migration
-- applied, as a superuser. Everything is rolled back.
--   psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/bug_hunt.sql
begin;
create function pg_temp.check(ok boolean, what text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FAILED: %', what; end if; raise notice 'ok: %', what; end $$;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000a1', 'hunt1@example.com', '{"username":"hunt.one"}'),
  ('00000000-0000-4000-8000-0000000000a2', 'hunt2@example.com', '{"username":"hunt.two"}');
select set_config('grimore.house_rpc', 'on', true);
update public.profiles set house_id = 'wanderers' where username in ('hunt.one', 'hunt.two');

do $$
declare
  a uuid := '00000000-0000-4000-8000-0000000000a1';
  b uuid := '00000000-0000-4000-8000-0000000000a2';
  v_book uuid; v_other uuid; v_game uuid; v_day date := public.utc_today() - 1; v_n int;
begin
  -- The nightly job pays the best half of the players who won.
  insert into public.house_seasons (name, starts_at, ends_at)
  select 'test', now() - interval '3 days', now() + interval '3 days'
  where not exists (select 1 from public.house_seasons where v_day::timestamptz >= starts_at and v_day::timestamptz < ends_at);
  delete from public.game_attempts where challenge_date = v_day;
  perform private.schedule_games_v2(v_day, 1);
  select id into v_game from public.daily_challenges where challenge_date = v_day and game::text = 'hangman';
  insert into public.game_attempts (user_id, challenge_id, game, challenge_date, status, started_at, completed_at, time_seconds) values
    (a, v_game, 'hangman', v_day, 'won', now() - interval '60 s', now(), 20),
    (b, v_game, 'hangman', v_day, 'won', now() - interval '60 s', now(), 40);
  perform private.house_daily();
  perform private.house_daily();
  select count(*) into v_n from public.house_points where action = 'placement' and user_id in (a, b);
  perform pg_temp.check(v_n = 1, 'one placement paid, once');
  perform pg_temp.check(exists (select 1 from public.house_points where action = 'placement' and user_id = a and points = 5), 'the faster of two players gets it');

  -- Notes and dates.
  select id into v_book from public.books order by id limit 1;
  select id into v_other from public.books order by id offset 1 limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform public.log_progress(v_book, 30);
  perform public.log_progress(v_book, 30, 'a thought');
  perform pg_temp.check((select pages_read from public.reading_sessions where user_id = a and note = 'a thought') = 0, 'a note without new pages is kept');
  perform pg_temp.check((select sum(pages_read) from public.reading_sessions where user_id = a) = 30, 'and adds no pages');
  insert into public.user_books (user_id, book_id, status) values (a, v_other, 'read');
  perform pg_temp.check((select finished_on is null and progress_percent = 100 from public.user_books where user_id = a and book_id = v_other), 'finished with no known date stays undated');

  -- A large highlight import fits.
  insert into public.user_quotes (user_id, body, position) select a, 'quote ' || i, 0 from generate_series(1, 700) i;
  perform pg_temp.check((select count(*) from public.user_quotes where user_id = a) = 700, 'more than 200 highlights import');
  raise notice 'ALL PASSED';
end $$;
rollback;
