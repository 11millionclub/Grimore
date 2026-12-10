-- GriMore — 0050 Local titles.
--
-- public.book_titles holds the title of a work in other languages
-- ("O Nome da Rosa", "Cien años de soledad"...), filled by
-- scripts/import-book-titles.mjs from Wikidata and Open Library, and by hand.
-- Readers can read them; only the service role writes them.
-- search_catalogue matches them, so a reader who only knows the local title
-- finds the book anywhere in the app, and the daily games show them.
--
-- Safe to apply on its own: nothing else depends on it yet.

create table if not exists public.book_titles (
  book_id uuid not null references public.books (id) on delete cascade,
  -- BCP 47 tag: 'pt', 'pt-BR', 'es', 'fr', 'de', 'it'...
  lang text not null check (lang ~ '^[a-z]{2,3}(-[A-Z][A-Za-z0-9]{1,7})?$'),
  title text not null check (char_length(btrim(title)) between 1 and 500),
  source text not null check (source in ('wikidata', 'openlibrary', 'manual')),
  updated_at timestamptz not null default now(),
  primary key (book_id, lang)
);
comment on table public.book_titles is 'Title of a work per language (BCP 47). Written by the service role only.';

-- search_catalogue runs as the caller and folds with private.fold (a pure
-- text function: upper case, no accents), so the caller may execute it.
grant execute on function private.fold(text) to authenticated, service_role;

-- Folded (accent- and case-free) title search, same folding as the games.
create index if not exists book_titles_fold_trgm on public.book_titles
  using gin (private.fold(title) extensions.gin_trgm_ops);
create index if not exists book_titles_fold_idx on public.book_titles (private.fold(title));

alter table public.book_titles enable row level security;
drop policy if exists "local titles are readable" on public.book_titles;
create policy "local titles are readable" on public.book_titles for select to authenticated using (true);
revoke all on public.book_titles from anon, authenticated;
grant select on public.book_titles to authenticated;
grant all on public.book_titles to service_role;

-- { "pt": "...", "es": "..." } for one book.
create or replace function private.book_titles_of(p_book uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(t.lang, t.title), '{}'::jsonb) from public.book_titles t where t.book_id = p_book
$$;

-- Catalogue search also matches local titles. Same signature and columns as
-- before, so every client keeps working.
create or replace function public.search_catalogue(p_query text, p_limit int default 20)
returns table (
  id uuid, title text, cover_url text, first_published_year smallint,
  authors text, score real
)
language sql
stable
security invoker
set search_path = ''
as $$
  with q as (
    select lower(regexp_replace(trim(p_query), '[^[:alnum:]]+', ' ', 'g')) as v,
           private.fold(regexp_replace(trim(p_query), '[^[:alnum:]]+', ' ', 'g')) as f
  )
  select b.id, b.title, b.cover_url, b.first_published_year,
    (select string_agg(a.name, ', ' order by ba.position)
       from public.book_authors ba join public.authors a on a.id = ba.author_id
      where ba.book_id = b.id and ba.role = 'author') as authors,
    greatest(
      extensions.similarity(b.normalized_title, q.v),
      coalesce((select max(extensions.similarity(private.fold(t.title), q.f))
         from public.book_titles t where t.book_id = b.id), 0),
      coalesce((select max(extensions.similarity(lower(a.name), q.v))
         from public.book_authors ba join public.authors a on a.id = ba.author_id
        where ba.book_id = b.id), 0) * 0.8
    )::real as score
  from public.books b, q
  where char_length(q.v) >= 2
    and (
      b.normalized_title operator(extensions.%) q.v
      or b.normalized_title like '%' || q.v || '%'
      or exists (
        select 1 from public.book_titles t
        where t.book_id = b.id
          and (private.fold(t.title) like '%' || q.f || '%' or private.fold(t.title) operator(extensions.%) q.f)
      )
      or exists (
        select 1 from public.book_authors ba join public.authors a on a.id = ba.author_id
        where ba.book_id = b.id and lower(a.name) like '%' || q.v || '%'
      )
    )
  order by score desc, b.is_curated desc, b.title
  limit least(greatest(p_limit, 1), 50)
$$;
revoke execute on function public.search_catalogue(text, int) from public, anon;
grant execute on function public.search_catalogue(text, int) to authenticated;
