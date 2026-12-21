import { booksInRange, dayMarks, daysTaken, monthGrid, spanOf, type DatedBook } from '../book-calendar';

const b = (id: string, start: string | null, finish: string | null, reading = false): DatedBook => ({ id, title: id, cover: null, start, finish, reading });

describe('book calendar', () => {
  it('lays a month out in Monday-first weeks', () => {
    const g = monthGrid(2026, 11); // December 2026 starts on a Tuesday
    expect(g.length % 7).toBe(0);
    expect(g[0]).toBeNull();
    expect(g[1]).toBe('2026-12-01');
    expect(g.filter(Boolean)).toHaveLength(31);
  });

  it('counts the days a book took, both ends included', () => {
    expect(daysTaken(b('a', '2026-12-03', '2026-12-12'), '2026-12-21')).toBe(10);
    expect(daysTaken(b('a', '2026-12-03', '2026-12-03'), '2026-12-21')).toBe(1);
    expect(daysTaken(b('a', '2026-12-18', null, true), '2026-12-21')).toBe(4);
    expect(daysTaken(b('a', null, null), '2026-12-21')).toBeNull();
  });

  it('keeps books that touch the month, newest first', () => {
    const list = [b('old', '2026-10-01', '2026-10-09'), b('spans', '2026-11-25', '2026-12-02'), b('now', '2026-12-15', null, true)];
    expect(booksInRange(list, '2026-12-01', '2026-12-31', '2026-12-21').map((x) => x.id)).toEqual(['now', 'spans']);
  });

  it('marks finish and start days and open books', () => {
    const days = ['2026-12-01', '2026-12-02', '2026-12-03'];
    const m = dayMarks([b('x', '2026-12-01', '2026-12-02'), b('y', '2026-12-02', null, true)], days, '2026-12-03');
    expect(m.get('2026-12-02')!.finished.map((x) => x.id)).toEqual(['x']);
    expect(m.get('2026-12-02')!.open).toBe(2);
    expect(m.get('2026-12-03')!.open).toBe(1);
    expect(spanOf(b('z', '2026-12-05', '2026-12-01'), '2026-12-21')).toEqual(['2026-12-01', '2026-12-05']);
  });
});
