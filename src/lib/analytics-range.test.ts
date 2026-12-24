import { describe, expect, it } from 'vitest';

import { todayRanges } from './analytics-range';

describe('todayRanges', () => {
  it('starts at 00:00 UTC today and ends now', () => {
    const now = Date.UTC(2026, 5, 10, 9, 30, 0);
    const { current, previous } = todayRanges(now);
    expect(current.from).toBe('2026-06-10T00:00:00.000Z');
    expect(current.to).toBe(new Date(now).toISOString());
    expect(previous).toEqual({
      from: '2026-06-09T00:00:00.000Z',
      to: '2026-06-10T00:00:00.000Z',
    });
  });
  it('includes a payment made earlier today', () => {
    const now = Date.UTC(2026, 5, 10, 0, 5, 0);
    const paid = Date.UTC(2026, 5, 10, 0, 1, 0);
    const { current } = todayRanges(now);
    expect(paid >= Date.parse(current.from) && paid <= Date.parse(current.to)).toBe(true);
  });
});
