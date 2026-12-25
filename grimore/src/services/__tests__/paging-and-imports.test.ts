import { allRows, chunks } from '@/lib/paging';

import { importRows } from '../imports';

const upserts: Record<string, unknown>[] = [];
jest.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: async () => ({ data: 'book-1', error: null }),
    from: () => ({
      upsert: async (row: Record<string, unknown>) => {
        upserts.push(row);
        return { data: null, error: null };
      },
    }),
  },
}));

describe('allRows', () => {
  it('goes past the 1000 rows the API returns per request', async () => {
    const data = Array.from({ length: 2345 }, (_, i) => i);
    expect(await allRows<number>(async (from, to) => ({ data: data.slice(from, to + 1), error: null }))).toHaveLength(2345);
  });
});

it('splits long id lists', () => {
  expect(chunks([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
});

describe('importRows', () => {
  beforeEach(() => upserts.splice(0));
  it('never erases a rating or finish date the file does not have', async () => {
    await importRows('me', [{ title: 'Dune', authors: ['Frank Herbert'], status: 'read' }]);
    expect(upserts[0]).not.toHaveProperty('rating');
    expect(upserts[0]).not.toHaveProperty('finished_on');
    expect(upserts[0]).not.toHaveProperty('started_on');
  });
  it('uses them when it does', async () => {
    await importRows('me', [{ title: 'Dune', authors: ['Frank Herbert'], status: 'read', rating: 4.25, finishedOn: '2020-02-02' }]);
    expect(upserts[0]).toMatchObject({ rating: 4.5, finished_on: '2020-02-02', started_on: null });
  });
});
