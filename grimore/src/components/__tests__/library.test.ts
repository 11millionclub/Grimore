import { CANON, SCENE_IDS, SCENES, sceneFor, toScene } from '../library-scenes';
import { GENRES } from '@/theme';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

describe('library environments', () => {
  test('there are eight, and all share the exact same bookcase geometry and capacity', () => {
    expect(SCENE_IDS).toHaveLength(8);
    for (const id of SCENE_IDS) {
      const s = SCENES[id];
      expect({ w: s.w, h: s.h, x0: s.x0, x1: s.x1, boards: [...s.boards] }).toEqual({ ...CANON, boards: [...CANON.boards] });
    }
  });

  test('every theme suggests an existing library', () => {
    for (const g of GENRES) expect(toScene(g.library)).not.toBeNull();
  });

  test('the library follows the theme until the reader picks one, and a pick survives theme changes', () => {
    expect(sceneFor(null, 'cottagecore')).toBe('cottagecore');
    expect(sceneFor('classic', 'scifi')).toBe('scifi'); // the old default counts as not chosen
    expect(sceneFor('coastal', 'gothic')).toBe('coastal');
    expect(sceneFor('coastal', 'minimalist')).toBe('coastal');
  });

  test('rooms saved before the eight environments map to the closest one', () => {
    expect(toScene('hobbit')).toBe('cottagecore');
    expect(toScene('palace')).toBe('gothic');
    expect(toScene('minimal')).toBe('minimalist');
  });
});
