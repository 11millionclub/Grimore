import { cardLabel, memoryCardSize, memoryRules, memoryShareText, memorySquares, memoryTime, mismatchPenalty, pairCosts } from '../memory';

describe('memory scoring', () => {
  it('lets the first eight mismatches go free, then adds 2 s each', () => {
    expect(mismatchPenalty(0)).toBe(0);
    expect(mismatchPenalty(8)).toBe(0);
    expect(mismatchPenalty(9)).toBe(2);
    expect(mismatchPenalty(15)).toBe(14);
  });

  it('reads tunable rules from the payload', () => {
    const r = memoryRules({ mismatch_free: 4, mismatch_penalty: 3, time_cap: 300 });
    expect(r).toMatchObject({ pairs: 8, cols: 4, mismatchFree: 4, mismatchPenalty: 3, hintPenalty: 10, timeCap: 300 });
    expect(mismatchPenalty(6, r)).toBe(6);
    expect(memoryRules({ pairs: 'x' }).pairs).toBe(8);
  });

  it('adds elapsed time, mismatches and the hint like the server', () => {
    expect(memoryTime(61.2, 10, 1)).toBe(62 + 4 + 10);
    expect(memoryTime(30, 3, 0)).toBe(30);
  });

  it('counts mismatches per pair from the running total', () => {
    expect(pairCosts([0, 0, 2, 5, 5])).toEqual([0, 0, 2, 3, 0]);
  });
});

describe('memory layout', () => {
  it('fits a 4x4 grid of 2:3 cards in 320 px', () => {
    const s = memoryCardSize(320 - 32, 2000);
    expect(s.gridWidth).toBeLessThanOrEqual(288);
    expect(s.height).toBe(Math.floor((s.width * 3) / 2));
    expect(s.width).toBeGreaterThanOrEqual(60);
  });

  it('shrinks to the height when the screen is short', () => {
    const s = memoryCardSize(390, 400);
    expect(s.height * 4 + 8 * 3).toBeLessThanOrEqual(400);
  });

  it('scales with the screen', () => {
    expect(memoryCardSize(430 - 32, 2000).width).toBeGreaterThan(memoryCardSize(320 - 32, 2000).width);
  });

  it('names cards for screen readers', () => {
    expect(cardLabel(4, null)).toBe('Card 5, face down');
    expect(cardLabel(4, { kind: 'cover' }, 'Dune')).toBe('Card 5, Dune cover');
    expect(cardLabel(0, { kind: 'title' }, 'Dune', true)).toBe('Card 1, title Dune, matched');
  });
});

describe('memory share text', () => {
  it('shows one square per pair in the order found, never positions', () => {
    expect(memorySquares([0, 1, 1, 4, 4, 4, 5, 9])).toBe('🟩🟨🟩🟧\n🟩🟩🟨🟧');
    expect(memorySquares([0, 0])).toBe('🟩🟩⬛⬛\n⬛⬛⬛⬛');
  });

  it('has the time and moves', () => {
    const t = memoryShareText('Memory', 3, true, 95, 14, [0, 0, 0, 0, 1, 1, 2, 6]);
    expect(t.startsWith('Grimore Memory #3 · 1:35 · 14 moves\n')).toBe(true);
    expect(memoryShareText('Memory', 3, false, null, 40, [0])).toContain('not this time');
  });
});
