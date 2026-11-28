import type { Genre } from './app-themes';

/** A full-bleed colour field for a Readers Codex slide: background, text and highlight. */
export type StoryField = { bg: string; fg: string; hi: string };

/**
 * Codex slides take their colours from the active genre theme, alternating
 * between its light and dark palettes so the story keeps a rhythm in any theme.
 */
export function storyFields(g: Genre) {
  const L = g.palettes.light;
  const D = g.palettes.dark;
  return {
    gold: { bg: D.gold, fg: D.bg, hi: D.bg },
    night: { bg: D.bg, fg: D.ink, hi: D.gold },
    dusk: { bg: D.surface2, fg: D.ink, hi: D.accent },
    accent: { bg: L.accent, fg: L.onAccent, hi: L.onAccent },
    paper: { bg: L.surface2, fg: L.ink, hi: L.accent },
  } satisfies Record<string, StoryField>;
}
export type StoryFields = ReturnType<typeof storyFields>;
