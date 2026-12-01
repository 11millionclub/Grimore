import { schemeFor, type Genre } from './app-themes';
import { contrast } from './contrast';

const best = (bg: string, options: string[]) => [...options].sort((a, b) => contrast(b, bg) - contrast(a, bg))[0];

/** A full-bleed colour field for a Readers Codex slide: background, text and highlight. */
export type StoryField = { bg: string; fg: string; hi: string };

/**
 * Codex slides take their colours from the active genre theme, alternating
 * between its light and dark palettes so the story keeps a rhythm in any theme.
 */
export function storyFields(g: Genre) {
  const L = g.palettes[schemeFor(g, 'light')];
  const D = g.palettes[schemeFor(g, 'dark')];
  const onGold = best(D.gold, [D.bg, '#101010', '#FFFFFF']);
  return {
    gold: { bg: D.gold, fg: onGold, hi: onGold },
    night: { bg: D.bg, fg: D.ink, hi: D.gold },
    dusk: { bg: D.surface2, fg: D.ink, hi: D.accent },
    accent: { bg: L.accent, fg: L.onAccent, hi: L.onAccent },
    paper: { bg: L.surface2, fg: L.ink, hi: L.accent },
  } satisfies Record<string, StoryField>;
}
export type StoryFields = ReturnType<typeof storyFields>;
