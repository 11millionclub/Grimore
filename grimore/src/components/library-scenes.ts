import { genre } from '@/theme/app-themes';

export type LibraryScene = 'minimalist' | 'fantasy' | 'cottagecore' | 'scifi' | 'gothic' | 'steampunk' | 'coastal' | 'dystopian';

/**
 * One canonical bookcase for every library (scripts/build-libraries.py draws
 * it into each environment at these exact coordinates): the same silhouette,
 * bay, six shelves and capacity everywhere. Units are half the 1254 px art.
 * Only the room around it and the bookcase's materials change.
 */
export const CANON = { w: 627, h: 627, x0: 169, x1: 458, boards: [75, 132.5, 190, 247.5, 305, 362.5, 420] } as const;

export type Scene = { name: string; image: number; w: number; h: number; x0: number; x1: number; boards: readonly number[]; light: boolean; /** RGB the overlays fade to: the room's floor. */ fade: string };
const scene = (name: string, image: number, light: boolean, fade: string): Scene => ({ name, image, light, fade, ...CANON });

export const SCENES: Record<LibraryScene, Scene> = {
  minimalist: scene('Minimalist', require('@/assets/images/libraries/minimalist.jpg'), true, '185,144,105'),
  fantasy: scene('Fantasy', require('@/assets/images/libraries/fantasy.jpg'), false, '114,74,77'),
  cottagecore: scene('Cottagecore', require('@/assets/images/libraries/cottagecore.jpg'), false, '105,65,39'),
  scifi: scene('Sci-Fi', require('@/assets/images/libraries/scifi.jpg'), false, '40,44,50'),
  gothic: scene('Romantic Gothic', require('@/assets/images/libraries/gothic.jpg'), false, '91,47,40'),
  steampunk: scene('Steampunk', require('@/assets/images/libraries/steampunk.jpg'), false, '113,57,34'),
  coastal: scene('Coastal', require('@/assets/images/libraries/coastal.jpg'), true, '178,136,107'),
  dystopian: scene('Dystopian', require('@/assets/images/libraries/dystopian.jpg'), false, '79,60,43'),
};
export const SCENE_IDS = Object.keys(SCENES) as LibraryScene[];
/** Rooms every reader has without unlocking (the free themes' rooms). */
export const FREE_SCENES: LibraryScene[] = ['minimalist', 'fantasy', 'cottagecore'];
/** Rooms saved before the eight environments, mapped to the closest one. */
const LEGACY_SCENES: Record<string, LibraryScene> = { classic: 'fantasy', hobbit: 'cottagecore', palace: 'gothic', academia: 'fantasy', simple: 'minimalist', minimal: 'minimalist' };
export function toScene(v: string | null | undefined): LibraryScene | null {
  if (!v) return null;
  if ((SCENE_IDS as string[]).includes(v)) return v as LibraryScene;
  return LEGACY_SCENES[v] ?? null;
}


/**
 * The library to show: the one the reader picked, or, until they pick one,
 * the environment that matches their app theme. Library and app theme are
 * separate choices: changing theme never overwrites a library they chose.
 * ("classic" was everyone's default before there was a choice, so it counts
 * as not chosen.)
 */
export function sceneFor(saved: string | null | undefined, themeGenre: string): LibraryScene {
  if (saved && saved !== 'classic') {
    const s = toScene(saved);
    if (s) return s;
  }
  return toScene(genre(themeGenre).library) ?? 'fantasy';
}
