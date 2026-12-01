import type { GenreId } from '@/theme/app-themes';

import { coastal } from './coastal';
import { cottagecore } from './cottagecore';
import { dystopian } from './dystopian';
import { fantasy } from './fantasy';
import { gothic } from './gothic';
import { minimalist } from './minimalist';
import { scifi } from './scifi';
import { steampunk } from './steampunk';
import type { ThemeArt } from './types';

export type { ThemeArt } from './types';

/** Each theme's own asset pack. No theme borrows another's art. */
export const ART: Record<GenreId, ThemeArt> = { minimalist, fantasy, cottagecore, scifi, gothic, steampunk, coastal, dystopian };
export const artFor = (g: GenreId): ThemeArt => ART[g] ?? ART.fantasy;
