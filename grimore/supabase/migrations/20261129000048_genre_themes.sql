-- GriMore — genre app themes (fonts + colours, light / dark / system).
--
-- user_preferences.app_theme now holds "genre:mode" (e.g. "romance:dark").
-- The old ids (ivory, midnight, paper, ...) stay valid: the app maps them to
-- the closest genre. Backward compatible: until this is applied the app keeps
-- the reader's choice on the device only.

insert into public.corner_items (key, kind, name, price_cents, sort_order, source)
values
  ('apptheme:fantasy', 'apptheme', 'Fantasy', null, 20, 'shop'),
  ('apptheme:romance', 'apptheme', 'Romance', null, 21, 'shop'),
  ('apptheme:scifi', 'apptheme', 'Science fiction', null, 22, 'shop'),
  ('apptheme:horror', 'apptheme', 'Horror', null, 23, 'shop'),
  ('apptheme:literary', 'apptheme', 'Literary fiction', null, 24, 'shop'),
  ('apptheme:mystery', 'apptheme', 'Mystery & crime', null, 25, 'shop'),
  ('apptheme:historical', 'apptheme', 'Historical', null, 26, 'shop'),
  ('apptheme:contemporary', 'apptheme', 'Contemporary & YA', null, 27, 'shop')
on conflict (key) do nothing;

-- The guard checks the genre part and the mode.
create or replace function private.guard_app_theme() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  it public.corner_items;
  v_theme text := split_part(new.app_theme, ':', 1);
  v_mode text := nullif(split_part(new.app_theme, ':', 2), '');
begin
  if v_mode is not null and v_mode not in ('light', 'dark', 'system') then
    raise exception 'unknown_item' using errcode = '22023';
  end if;
  select * into it from public.corner_items where key = 'apptheme:' || v_theme;
  if not found then raise exception 'unknown_item' using errcode = '22023'; end if;
  if private.paywalls_on() and it.price_cents is not null
     and not exists (select 1 from public.corner_purchases where user_id = new.user_id and item_key = it.key)
     and not exists (select 1 from public.user_items u where u.user_id = new.user_id and u.item_key = it.key) then
    raise exception 'item_not_owned' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_app_theme() from public, anon, authenticated;
