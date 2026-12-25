import { localDateKey, parseDay } from '../dates';

describe('calendar days', () => {
  it('reads a stored date as that same day on the reader’s calendar', () => {
    const d = parseDay('2026-01-01');
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 0, 1]);
  });
  it('keeps timestamps as exact moments', () => {
    expect(parseDay('2026-01-01T10:00:00Z').getTime()).toBe(Date.UTC(2026, 0, 1, 10));
  });
  it('uses the local day, not the UTC one', () => {
    expect(localDateKey(new Date(2026, 11, 31, 23, 30))).toBe('2026-12-31');
    expect(localDateKey(new Date(2027, 0, 1, 0, 30))).toBe('2027-01-01');
  });
});
