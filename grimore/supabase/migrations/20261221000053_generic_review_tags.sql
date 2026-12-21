-- More generic review tags (how it felt, story and writing, verdict) next to the
-- tropes. The list only grows: every key accepted before is still accepted, so
-- existing reviews stay valid and older app versions keep working.
create or replace function private.valid_review_tags(t text[]) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(cardinality(t), 0) <= 8
     and t <@ array[
       'unputdownable', 'brain-chemistry', 'cried', 'funny', 'cozy', 'dark-heavy', 'thought-provoking', 'atmospheric', 'comfort-read', 'hopeful', 'beautiful-prose', 'great-characters', 'strong-lead', 'plot-twist', 'world-building', 'fast-paced', 'slow-start', 'great-ending', 'weak-ending', 'learned-a-lot', 'book-boyfriend', 'must-read', 'hidden-gem', 'overhyped', 'would-reread', 'quick-read', 'long-but-worth', 'book-club', 'great-audiobook', 'almost-dnf', 'enemies-to-lovers', 'forced-proximity', 'slow-burn', 'love-triangle', 'found-family', 'morally-grey', 'grumpy-sunshine', 'fake-dating', 'second-chance', 'chosen-one', 'unreliable-narrator', 'coming-of-age', 'underdog', 'heist', 'whodunit'
     ]::text[];
$$;
