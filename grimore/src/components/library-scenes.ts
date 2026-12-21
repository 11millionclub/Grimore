import { genre } from '@/theme/app-themes';

export type LibraryScene = 'minimalist' | 'fantasy' | 'cottagecore' | 'scifi' | 'gothic' | 'steampunk' | 'coastal' | 'dystopian';

/**
 * Every room keeps its own painted bookcase (scripts/build-libraries.py only
 * removes the painted name and empties Cottagecore's shelves). Units are half
 * the 1254 px art: `x0..x1` is the inside of the bay, `boards` are the tops of
 * the painted boards (the first one is the ceiling of the top shelf), so every
 * room has six shelves. Books are sized to the bay's width (see `unit`), so
 * every room holds the same number of books.
 */
export type Scene = { name: string; image: number; w: number; h: number; x0: number; x1: number; boards: readonly number[]; light: boolean; /** RGB the overlays fade to: the room's floor. */ fade: string };
const half = (v: number[]) => v.map((x) => x / 2);
const scene = (name: string, image: number, light: boolean, fade: string, bay: [number, number], boards: number[]): Scene => ({ name, image, light, fade, w: 627, h: 627, x0: bay[0] / 2, x1: bay[1] / 2, boards: half(boards) });

/** The bay width books are measured against: a wider bay gets proportionally thicker books. */
export const REF_BAY = 380;
export const unit = (s: Scene) => (s.x1 - s.x0) / REF_BAY;

export const SCENES: Record<LibraryScene, Scene> = {
  minimalist: scene('Minimalist', require('@/assets/images/libraries/minimalist.jpg'), true, '185,144,105', [234, 1020], [219, 335, 466, 594, 717, 832, 959]),
  fantasy: scene('Fantasy', require('@/assets/images/libraries/fantasy.jpg'), false, '114,74,77', [259, 1008], [208, 333, 460, 584, 708, 830, 951]),
  cottagecore: scene('Cottagecore', require('@/assets/images/libraries/cottagecore.jpg'), false, '105,65,39', [259, 1008], [252, 360, 468, 576, 684, 791, 904]),
  scifi: scene('Sci-Fi', require('@/assets/images/libraries/scifi.jpg'), false, '40,44,50', [234, 1058], [206, 332, 459, 583, 706, 826, 945]),
  gothic: scene('Romantic Gothic', require('@/assets/images/libraries/gothic.jpg'), false, '91,47,40', [259, 1008], [207, 319, 436, 555, 672, 788, 903]),
  steampunk: scene('Steampunk', require('@/assets/images/libraries/steampunk.jpg'), false, '113,57,34', [246, 1008], [203, 320, 438, 553, 669, 786, 903]),
  coastal: scene('Coastal', require('@/assets/images/libraries/coastal.jpg'), true, '178,136,107', [246, 1070], [203, 314, 432, 547, 660, 775, 890]),
  dystopian: scene('Dystopian', require('@/assets/images/libraries/dystopian.jpg'), false, '79,60,43', [184, 982], [201, 306, 420, 532, 646, 756, 862]),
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
