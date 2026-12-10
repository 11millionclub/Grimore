-- GriMore — 0051 Memory game type.
--
-- Its own migration: Postgres cannot use a new enum value in the transaction
-- that adds it. 0052 (functions and scheduling) must be applied after this one.

alter type public.game_type add value if not exists 'memory';
