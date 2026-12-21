/**
 * Phrases readers can pin on a review, in groups for the picker. Keys match
 * private.valid_review_tags in the database: add new keys there first (old keys
 * are never removed, so past reviews stay valid).
 */
type Tag = { key: string; label: string; trope?: true };
export type TagGroup = { id: string; title: string; tags: readonly Tag[] };

export const TAG_GROUPS: readonly TagGroup[] = [
  {
    id: 'feel',
    title: 'How it felt',
    tags: [
      { key: 'unputdownable', label: 'Could not put it down' },
      { key: 'brain-chemistry', label: 'Changed my brain chemistry' },
      { key: 'cried', label: 'Made me cry' },
      { key: 'funny', label: 'Laughed out loud' },
      { key: 'cozy', label: 'Cozy read' },
      { key: 'dark-heavy', label: 'Dark and heavy' },
      { key: 'thought-provoking', label: 'Made me think' },
      { key: 'atmospheric', label: 'Atmospheric' },
      { key: 'comfort-read', label: 'Comfort read' },
      { key: 'hopeful', label: 'Hopeful' },
    ],
  },
  {
    id: 'story',
    title: 'Story and writing',
    tags: [
      { key: 'beautiful-prose', label: 'Beautiful writing' },
      { key: 'great-characters', label: 'Unforgettable characters' },
      { key: 'strong-lead', label: 'Strong main character' },
      { key: 'plot-twist', label: 'Did not see that twist coming' },
      { key: 'world-building', label: 'Immersive world' },
      { key: 'fast-paced', label: 'Fast-paced' },
      { key: 'slow-start', label: 'Slow start, worth it' },
      { key: 'great-ending', label: 'Perfect ending' },
      { key: 'weak-ending', label: 'Ending let me down' },
      { key: 'learned-a-lot', label: 'Learned a lot' },
      { key: 'book-boyfriend', label: 'Unparalleled book boyfriend' },
    ],
  },
  {
    id: 'verdict',
    title: 'Verdict',
    tags: [
      { key: 'must-read', label: 'Must read' },
      { key: 'hidden-gem', label: 'Hidden gem' },
      { key: 'overhyped', label: 'Did not live up to the hype' },
      { key: 'would-reread', label: 'Would reread' },
      { key: 'quick-read', label: 'Quick read' },
      { key: 'long-but-worth', label: 'Long, but worth it' },
      { key: 'book-club', label: 'Great for book clubs' },
      { key: 'great-audiobook', label: 'Great as an audiobook' },
      { key: 'almost-dnf', label: 'Almost gave up' },
    ],
  },
  {
    id: 'tropes',
    title: 'Tropes',
    tags: [
      { key: 'enemies-to-lovers', label: 'Enemies to lovers', trope: true },
      { key: 'forced-proximity', label: 'Forced proximity', trope: true },
      { key: 'slow-burn', label: 'Slow burn', trope: true },
      { key: 'love-triangle', label: 'Love triangle', trope: true },
      { key: 'found-family', label: 'Found family', trope: true },
      { key: 'morally-grey', label: 'Morally grey', trope: true },
      { key: 'grumpy-sunshine', label: 'Grumpy x sunshine', trope: true },
      { key: 'fake-dating', label: 'Fake dating', trope: true },
      { key: 'second-chance', label: 'Second chance', trope: true },
      { key: 'chosen-one', label: 'Chosen one', trope: true },
      { key: 'unreliable-narrator', label: 'Unreliable narrator', trope: true },
      { key: 'coming-of-age', label: 'Coming of age', trope: true },
      { key: 'underdog', label: 'Underdog story', trope: true },
      { key: 'heist', label: 'Heist', trope: true },
      { key: 'whodunit', label: 'Whodunit', trope: true },
    ],
  },
];

export const REVIEW_TAGS: readonly Tag[] = TAG_GROUPS.flatMap((g) => g.tags);
export type ReviewTag = string;
export const MAX_REVIEW_TAGS = 8;
export const TROPES = REVIEW_TAGS.filter((t) => t.trope);
export const tagLabel = (key: string) => REVIEW_TAGS.find((t) => t.key === key)?.label ?? key.replace(/-/g, ' ');

