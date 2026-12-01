import type { ReactElement } from 'react';

import type { Palette } from '@/theme/colors';

export type Art = { dark: boolean; c: Palette };
export type SceneProps = Art & { width: number; height: number };
export type MotifProps = Art & { size: number; color?: string };

/**
 * One theme's asset pack (V2 spec, sections 6, 7 and 19). Every piece is a
 * separate SVG component, drawn for the theme's own palette in light or dark,
 * never cropped from the library art and never carrying baked-in text.
 */
export type ThemeArt = {
  /** Page header: a wide scene with a calm centre for the live page title. */
  Header: (p: SceneProps) => ReactElement;
  /** Profile banner: richer scenery, a quiet centre for the avatar and name. */
  Banner: (p: SceneProps) => ReactElement;
  /** Four to six standalone motifs, by name. */
  motifs: Record<string, (p: MotifProps) => ReactElement>;
  /** The motif used beside section titles. */
  mark: string;
  /** Two divider ornaments. */
  dividers: [(p: Art & { width: number }) => ReactElement, (p: Art & { width: number }) => ReactElement];
  /** Two card-corner treatments (drawn for the top-left corner; mirrored for others). */
  corners: [(p: MotifProps) => ReactElement, (p: MotifProps) => ReactElement];
  /** Empty-state illustration. */
  Empty: (p: MotifProps) => ReactElement;
  /** Two theme avatar frames, drawn around a box of `size` (the avatar's outer ring). */
  frames: [(p: MotifProps) => ReactElement, (p: MotifProps) => ReactElement];
};
