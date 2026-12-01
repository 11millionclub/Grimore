-- GriMore — the theme catalogue, library environments and frames of the
-- Visual Design & Theme Specification (1 December 2026).
--
-- Backward compatible: only adds catalogue rows and relaxes the app-theme
-- guard. Old values (ivory, midnight, classic, hobbit, ember, ...) stay valid;
-- the app maps them to the closest new theme, library or frame. Until this is
-- applied the app keeps a new theme choice on the device only, and saving one
-- of the new libraries or frames is refused by the server.

-- App themes: user_preferences.app_theme holds "family:mode" (e.g. "academia:dark").
insert into public.corner_items (key, kind, name, price_cents, sort_order, source) values
  ('apptheme:minimalist', 'apptheme', 'Minimalist', null, 20, 'shop'),
  ('apptheme:fantasy', 'apptheme', 'Fantasy', null, 21, 'shop'),
  ('apptheme:cottagecore', 'apptheme', 'Cottagecore', null, 22, 'shop'),
  ('apptheme:scifi', 'apptheme', 'Sci-Fi', 149, 23, 'shop'),
  ('apptheme:academia', 'apptheme', 'Academia', 149, 24, 'shop'),
  ('apptheme:gothic', 'apptheme', 'Romantic Gothic', 149, 25, 'shop'),
  ('apptheme:steampunk', 'apptheme', 'Steampunk', 149, 26, 'shop'),
  ('apptheme:coastal', 'apptheme', 'Coastal', 149, 27, 'shop'),
  ('apptheme:dystopian', 'apptheme', 'Dystopian', 149, 28, 'shop')
on conflict (key) do nothing;

-- The eight library environments (one shared bookcase; only the room changes).
insert into public.corner_items (key, kind, name, price_cents, sort_order, source) values
  ('library:minimalist', 'library', 'Minimalist', null, 10, 'shop'),
  ('library:fantasy', 'library', 'Fantasy', null, 11, 'shop'),
  ('library:cottagecore', 'library', 'Cottagecore', null, 12, 'shop'),
  ('library:scifi', 'library', 'Sci-Fi', 199, 13, 'shop'),
  ('library:gothic', 'library', 'Romantic Gothic', 199, 14, 'shop'),
  ('library:steampunk', 'library', 'Steampunk', 199, 15, 'shop'),
  ('library:coastal', 'library', 'Coastal', 199, 16, 'shop'),
  ('library:dystopian', 'library', 'Dystopian', 199, 17, 'shop')
on conflict (key) do nothing;

-- Frames: Black, White and Gold in every theme, and two in the theme's own colours.
insert into public.corner_items (key, kind, name, price_cents, sort_order, source) values
  ('frame:black', 'frame', 'Black', null, 20, 'shop'),
  ('frame:white', 'frame', 'White', null, 21, 'shop'),
  ('frame:theme-a', 'frame', 'Theme colour', null, 22, 'shop'),
  ('frame:theme-b', 'frame', 'Theme metal', null, 23, 'shop')
on conflict (key) do nothing;
-- Gold becomes one of the three universal frames, free for everyone.
update public.corner_items set price_cents = null where key = 'frame:gold';

-- Point rewards for the old paid app themes are no longer offered.
update public.point_rewards set active = false
where item_key in ('apptheme:rose', 'apptheme:velvet', 'apptheme:academia', 'apptheme:celestial', 'apptheme:emerald');

-- The guard checks the family part and the mode.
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
