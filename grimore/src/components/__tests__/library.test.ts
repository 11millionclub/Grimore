import { pack, spineWidth, thickness } from '../library-pack';
import { SCENE_IDS, SCENES, sceneFor, toScene } from '../library-scenes';
import { GENRES } from '@/theme';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

describe('library environments', () => {
  test('there are eight, each with six painted shelves, and all hold the same number of books', () => {
    expect(SCENE_IDS).toHaveLength(8);
    const books = Array.from({ length: 1500 }, (_, i) => ({ id: `b${i}`, title: `Book ${i}`, authors: `Author ${i % 37}`, pages: 200 + ((i * 37) % 400) }));
    const perCase = SCENE_IDS.map((id) => {
      const s = SCENES[id];
      expect(s.boards).toHaveLength(7);
      for (let i = 1; i < s.boards.length; i++) expect(s.boards[i] - s.boards[i - 1]).toBeGreaterThan(45);
      expect(s.x1 - s.x0).toBeGreaterThan(300);
      return pack(books, s)[0].reduce((n, r) => n + r.spines.length, 0);
    });
    expect(new Set(perCase).size).toBe(1);
  });

  test('books are as thick as their page count and stay inside the bay, on their shelf', () => {
    expect(thickness(320)).toBeCloseTo(0.119, 2);
    expect(spineWidth(1000, 1)).toBeGreaterThan(spineWidth(320, 1) * 2.4);
    expect(spineWidth(40, 1)).toBe(3);
    const books = Array.from({ length: 900 }, (_, i) => ({ id: `b${i}`, title: `Book ${i}`, authors: 'A', pages: 90 + ((i * 53) % 1100), cover_url: 'x' }));
    for (const id of SCENE_IDS) {
      const s = SCENES[id];
      for (const page of pack(books, s))
        page.forEach((row, r) => {
          const clear = s.boards[r + 1] - s.boards[r];
          for (const b of row.spines) {
            expect(b.x).toBeGreaterThanOrEqual(0);
            expect(s.x0 + 2 + b.x + b.w).toBeLessThanOrEqual(s.x1);
            expect(b.h).toBeLessThan(clear);
            expect(b.w / b.h).toBeLessThan(0.5);
          }
        });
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
