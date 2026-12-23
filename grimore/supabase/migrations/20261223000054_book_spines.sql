-- Book spines: the colours of a book's spine, taken from its cover by the
-- spine-colors Edge Function ({ v, bg, ink, accent } as hex strings, or
-- { v, failed: true } when the cover could not be read). Nullable and only
-- written by the service role, so the app keeps working before and after.
alter table public.books add column if not exists spine jsonb;

comment on column public.books.spine is 'Spine colours from the cover: {v, bg, ink, accent} (hex) or {v, failed}. Written by the spine-colors Edge Function.';
