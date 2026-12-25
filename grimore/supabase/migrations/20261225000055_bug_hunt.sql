-- GriMore: fixes found by running the app's own queries against a real database.
-- Safe to run more than once.

-- 1. Daily placement points were never paid. The query alias "r" clashed with
--    the loop variable "r", so the nightly job stopped with an error as soon as
--    anyone had won a game the day before. The season close in the same job
--    never ran either.
CREATE OR REPLACE FUNCTION private.award_placements(p_day date)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v record; v_season int;
begin
  select id into v_season from public.house_seasons where p_day::timestamptz >= starts_at and p_day::timestamptz < ends_at limit 1;
  if v_season is null then return; end if;
  for v in
    with finished as (
      select a.id, a.user_id, a.challenge_id, a.status, a.time_seconds,
             count(*) over (partition by a.challenge_id) as players
      from public.game_attempts a where a.challenge_date = p_day and a.status <> 'in_progress' and private.is_v2_game(a.game)
    ), ranked as (
      select f.*, rank() over (partition by f.challenge_id order by f.time_seconds) as place
      from finished f where f.status = 'won'
    )
    select r.id, r.user_id, p.house_id, r.place::numeric / r.players as pct
    from ranked r join public.profiles p on p.id = r.user_id
    where p.house_id is not null
      and not exists (select 1 from public.house_points hp where hp.action = 'flagged' and hp.source_id = r.id::text)
  loop
    if v.pct <= 0.10 then perform private.add_points(v.user_id, v.house_id, v_season, 'placement', 15, v.id::text);
    elsif v.pct <= 0.25 then perform private.add_points(v.user_id, v.house_id, v_season, 'placement', 10, v.id::text);
    elsif v.pct <= 0.50 then perform private.add_points(v.user_id, v.house_id, v_season, 'placement', 5, v.id::text);
    end if;
  end loop;
end;
$function$;

CREATE OR REPLACE FUNCTION private.house_daily()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s public.house_seasons;
begin
  -- A problem with one day's placements must never stop a season from closing.
  begin
    perform private.award_placements(public.utc_today() - 1);
  exception when others then
    raise warning 'award_placements failed: %', sqlerrm;
  end;
  for s in select * from public.house_seasons where ends_at <= now() and winner_house_id is null loop
    update public.house_seasons set winner_house_id = (
      select g.house_id from public.get_house_standings(s.id) g where g.points > 0 order by g.points_per_member desc limit 1
    ) where id = s.id;
    perform private.close_season(s.id);
    if not exists (select 1 from public.house_seasons where starts_at >= s.ends_at) then
      insert into public.house_seasons (name, starts_at, ends_at)
      values ('Season ' || (s.id + 1), s.ends_at, s.ends_at + interval '84 days');
    end if;
  end loop;
end;
$function$;

-- Pay the placements missed since the current season started, dated the
-- morning after each game day (paid once: a repeated run adds nothing).
insert into public.house_points (user_id, house_id, season_id, action, points, source_id, created_at)
select w.user_id, p.house_id, s.id, 'placement',
       case when w.pct <= 0.10 then 15 when w.pct <= 0.25 then 10 else 5 end,
       w.id::text, (w.challenge_date + 1)::timestamp at time zone 'utc' + interval '10 minutes'
from (
  select f.id, f.user_id, f.challenge_date, f.status,
         rank() over (partition by f.challenge_id, f.status order by f.time_seconds)::numeric / count(*) over (partition by f.challenge_id) as pct
  from public.game_attempts f
  where f.status <> 'in_progress' and private.is_v2_game(f.game) and f.challenge_date < public.utc_today()
) w
join public.profiles p on p.id = w.user_id and p.house_id is not null
join public.house_seasons s on now() >= s.starts_at and now() < s.ends_at and w.challenge_date::timestamptz >= s.starts_at
where w.status = 'won' and w.pct <= 0.50
  and not exists (select 1 from public.house_points hp where hp.action = 'flagged' and hp.source_id = w.id::text)
on conflict do nothing;

-- 2. A session note written without moving the page was thrown away.
CREATE OR REPLACE FUNCTION public.log_progress(p_book uuid, p_page integer, p_note text DEFAULT NULL::text, p_share boolean DEFAULT false, p_audience text DEFAULT 'public'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_me uuid := auth.uid();
  v_ub public.user_books;
  v_total int;
  v_prev int;
  v_post uuid;
begin
  if v_me is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  if p_page is null or p_page < 0 or p_page > 50000 then raise exception 'invalid_page' using errcode = '22023'; end if;
  if p_audience not in ('public', 'followers') then raise exception 'invalid_audience' using errcode = '22023'; end if;
  if p_note is not null and char_length(p_note) > 2000 then raise exception 'note_too_long' using errcode = '22023'; end if;

  select * into v_ub from public.user_books where user_id = v_me and book_id = p_book for update;
  if not found then
    insert into public.user_books (user_id, book_id, status) values (v_me, p_book, 'reading')
    returning * into v_ub;
  end if;

  select coalesce(e.page_count, b.page_count_estimate) into v_total
  from public.books b left join public.book_editions e on e.id = v_ub.edition_id
  where b.id = p_book;
  if v_total is not null and v_total > 0 and p_page > v_total then p_page := v_total; end if;

  v_prev := coalesce(v_ub.current_page, 0);
  update public.user_books
  set current_page = p_page,
      progress_percent = case when v_total > 0 then least(100, round(p_page * 100.0 / v_total))::int2 else progress_percent end,
      status = case when status in ('want_to_read', 'on_hold', 'dnf') then 'reading' else status end
  where id = v_ub.id;

  -- A note is kept even when the page did not move (it counts as 0 pages).
  if p_page > v_prev or nullif(trim(p_note), '') is not null then
    insert into public.reading_sessions (user_id, user_book_id, started_at, ended_at, start_page, end_page, note)
    values (v_me, v_ub.id, now(), now(), least(v_prev, p_page), p_page, nullif(trim(p_note), ''));
  end if;

  if p_share then
    insert into public.posts (user_id, kind, book_id, page, body, audience)
    values (v_me, 'progress', p_book, p_page, nullif(trim(p_note), ''), p_audience)
    returning id into v_post;
  end if;

  return jsonb_build_object(
    'user_book_id', v_ub.id, 'page', p_page, 'total', v_total,
    'pages_logged', greatest(p_page - v_prev, 0), 'post_id', v_post
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.log_progress_percent(p_book uuid, p_percent integer, p_note text DEFAULT NULL::text, p_share boolean DEFAULT false, p_audience text DEFAULT 'public'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_me uuid := auth.uid();
  v_ub public.user_books;
  v_total int;
  v_prev_pct int;
  v_prev_page int;
  v_page int;
  v_post uuid;
begin
  if v_me is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  if p_percent is null or p_percent < 0 or p_percent > 100 then raise exception 'invalid_percent' using errcode = '22023'; end if;
  if p_audience not in ('public', 'followers') then raise exception 'invalid_audience' using errcode = '22023'; end if;
  if p_note is not null and char_length(p_note) > 2000 then raise exception 'note_too_long' using errcode = '22023'; end if;

  select * into v_ub from public.user_books where user_id = v_me and book_id = p_book for update;
  if not found then
    insert into public.user_books (user_id, book_id, status) values (v_me, p_book, 'reading') returning * into v_ub;
  end if;
  select coalesce(e.page_count, b.page_count_estimate) into v_total
  from public.books b left join public.book_editions e on e.id = v_ub.edition_id where b.id = p_book;

  v_prev_pct := coalesce(v_ub.progress_percent, 0);
  v_prev_page := coalesce(v_ub.current_page, 0);
  v_page := case when v_total > 0 then round(p_percent * v_total / 100.0)::int else v_ub.current_page end;

  update public.user_books
  set progress_percent = p_percent::int2,
      current_page = v_page,
      status = case when status in ('want_to_read', 'on_hold', 'dnf') then 'reading' else status end
  where id = v_ub.id;

  if p_percent > v_prev_pct or nullif(trim(p_note), '') is not null then
    insert into public.reading_sessions (user_id, user_book_id, started_at, ended_at, start_page, end_page, note)
    values (v_me, v_ub.id, now(), now(), case when v_total > 0 then least(v_prev_page, v_page) end, case when v_total > 0 then v_page end, nullif(trim(p_note), ''));
  end if;

  if p_share then
    insert into public.posts (user_id, kind, book_id, page, body, audience)
    values (v_me, 'progress', p_book, v_page, nullif(trim(p_note), ''), p_audience)
    returning id into v_post;
  end if;

  return jsonb_build_object('user_book_id', v_ub.id, 'percent', p_percent, 'page', v_page, 'total', v_total,
    'percent_logged', greatest(p_percent - v_prev_pct, 0), 'post_id', v_post);
end;
$function$;

-- 3. Finished books with no known date (imports, a photographed shelf) were
--    stamped as finished today, which filled this year's goal and statistics.
--    The app sends the date itself when you finish a book.
CREATE OR REPLACE FUNCTION private.user_books_status_dates()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if new.status = 'reading' and new.started_on is null then
    new.started_on := public.utc_today();
  end if;
  if new.status = 'read' then
    new.progress_percent := 100;
  end if;
  return new;
end;
$function$;

-- 4. Importing e-reader highlights stopped silently at 200 quotes (an import holds up to 2000).
drop trigger if exists user_quotes_rate_limit on public.user_quotes;
create trigger user_quotes_rate_limit before insert on public.user_quotes
  for each row execute function private.enforce_rate_limit('2500', '1 hour', 'user_id', 'created_at');

-- 5. Links between tables without an index: deleting a book, edition, account or
--    community had to read the whole table on the other side.
create index if not exists analytics_events_user_id_fk_idx on public.analytics_events (user_id);
create index if not exists community_invites_created_by_fk_idx on public.community_invites (created_by);
create index if not exists content_reports_community_reply_id_fk_idx on public.content_reports (community_reply_id);
create index if not exists content_reports_community_thread_id_fk_idx on public.content_reports (community_thread_id);
create index if not exists corners_community_banner_id_fk_idx on public.corners (community_banner_id);
create index if not exists focus_sessions_book_id_fk_idx on public.focus_sessions (book_id);
create index if not exists house_points_house_id_fk_idx on public.house_points (house_id);
create index if not exists profiles_house_id_fk_idx on public.profiles (house_id);
create index if not exists user_books_edition_id_fk_idx on public.user_books (edition_id);
