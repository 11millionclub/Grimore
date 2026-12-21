import { groupSagas, hash, type SagaBook } from '@/utils/sagas';

import { unit, type Scene } from './library-scenes';

/** Cloth bindings in jewel tones; one per saga so a series reads as a set. */
const BINDINGS = [
  { bg: '#5E1A22', ink: '#E2C27A' },
  { bg: '#1E2748', ink: '#E2C27A' },
  { bg: '#1E3A2D', ink: '#E2C27A' },
  { bg: '#3B2346', ink: '#E2C27A' },
  { bg: '#17171B', ink: '#D9B866' },
  { bg: '#E8DDC6', ink: '#5A3A1A' },
  { bg: '#173C42', ink: '#E2C27A' },
  { bg: '#6E3A1E', ink: '#F0D9A0' },
  { bg: '#40122A', ink: '#E2C27A' },
];

export type ShelfBook = SagaBook & { cover_url?: string | null; featured?: boolean };
export type Spine = { book: ShelfBook; x: number; w: number; h: number; bind: (typeof BINDINGS)[number]; saga: string };
export type Row = { spines: Spine[]; face: { book: ShelfBook; w: number; h: number } | null };

/**
 * Lay books along the boards (source pixels), a little gap between sagas.
 * Books you are reading stand face-out at the end of the top shelves, like
 * a bookshop display. Returns one page per bookcase.
 */
export function pack(books: ShelfBook[], scene: Scene) {
  const rows = scene.boards.length - 1;
  const u = unit(scene);
  const width = scene.x1 - scene.x0 - 4 * u;
  const rowH = (r: number) => scene.boards[r + 1] - scene.boards[r] - 6;
  const featured = books.filter((b) => b.featured && b.cover_url).slice(0, Math.min(3, rows));
  const faceIds = new Set(featured.map((b) => b.id));
  const blank = (withFaces: boolean): Row[] =>
    Array.from({ length: rows }, (_, r) => {
      const f = withFaces ? featured[r] : undefined;
      const h = rowH(r) * 0.9;
      return { spines: [], face: f ? { book: f, w: h * 0.66, h } : null };
    });
  const pages: Row[][] = [];
  let page = blank(true);
  let row = 0;
  const x0 = 2 * u;
  let x = x0;
  const room = (r: number) => width - (page[r].face ? page[r].face!.w + 5 : 0);
  for (const saga of groupSagas(books.filter((b) => !faceIds.has(b.id)))) {
    const bind = BINDINGS[hash(saga.key) % BINDINGS.length];
    saga.books.forEach((book, i) => {
      const w = Math.min(19, Math.max(13, 11 + (book.pages ?? 320) / 80)) * u;
      const gap = (i === 0 && x > x0 ? 4 : 0.6) * u;
      if (x + gap + w > room(row)) {
        row += 1;
        x = x0;
        if (row >= rows) {
          pages.push(page);
          page = blank(false);
          row = 0;
        }
      }
      const h = rowH(row) * (0.74 + (hash(book.id) % 20) / 100);
      page[row].spines.push({ book, x: x + (x > x0 ? gap : 0), w, h, bind, saga: saga.name });
      x += (x > x0 ? gap : 0) + w;
    });
  }
  if (page.some((r) => r.spines.length || r.face) || !pages.length) pages.push(page);
  return pages;
}

