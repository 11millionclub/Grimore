import { gameImageUrls } from '../game-assets';

test('collects every cover in a game, once', () => {
  const urls = gameImageUrls({
    payload: { cover_url: 'https://c.test/a.jpg', covers: ['https://c.test/b.jpg', 'https://c.test/a.jpg'], candidates: [{ id: '1', title: 'X', cover_url: 'https://covers.openlibrary.org/b/id/1-M' }], clues: ['A book about https://not.an/image'] },
    view: { level: 2 },
  });
  expect(urls).toEqual(['https://c.test/a.jpg', 'https://c.test/b.jpg', 'https://covers.openlibrary.org/b/id/1-M']);
});
