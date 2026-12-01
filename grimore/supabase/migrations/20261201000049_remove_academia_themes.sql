-- GriMore V2 — Light and Dark Academia are removed from the theme catalogue.
--
-- Data-safe: nothing is deleted. The catalogue row stays (old saved values
-- remain valid and the app maps "academia" to Fantasy), but it can no longer
-- be unlocked with points.
update public.point_rewards set active = false where item_key = 'apptheme:academia';
