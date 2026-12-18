import { describe, expect, it } from 'vitest';
import { bestHourWindow, getStatsInsight, productiveMsByHour } from './insights';
import { MS_PER_HOUR, MS_PER_MINUTE } from './time';
import type { Category } from '../types';

const cats: Category[] = [
  { id: 'w', name: 'Work', color: '#2f5d9a', type: 'productive', archived: false },
  { id: 'g', name: 'Games', color: '#f97316', type: 'wasted', archived: false },
];
const d = (day: number, h: number, m = 0) => new Date(2026, 5, day, h, m).getTime(); // June 2026
const e = (id: string, cat: string, start: number, end: number) => ({ id, categoryId: cat, start, end });

describe('productiveMsByHour', () => {
  it('splits an entry across hours and ignores wasted time', () => {
    const bins = productiveMsByHour(
      [e('a', 'w', d(10, 9, 30), d(10, 11, 15)), e('b', 'g', d(10, 9), d(10, 10))],
      null, cats, d(10, 0), d(11, 0), d(10, 12),
    );
    expect(bins[9]).toBe(30 * MS_PER_MINUTE);
    expect(bins[10]).toBe(MS_PER_HOUR);
    expect(bins[11]).toBe(15 * MS_PER_MINUTE);
  });
});

describe('bestHourWindow', () => {
  it('returns null with too little data', () => {
    expect(bestHourWindow(new Array(24).fill(0))).toBeNull();
  });
  it('picks the busiest two-hour window', () => {
    const bins = new Array(24).fill(0);
    bins[9] = MS_PER_HOUR;
    bins[10] = MS_PER_HOUR;
    bins[15] = 20 * MS_PER_MINUTE;
    expect(bestHourWindow(bins)).toBe(9);
  });
});

describe('getStatsInsight', () => {
  const now = d(12, 18); // Friday 12 June 2026
  it('compares to the previous week and names best hours', () => {
    const entries = [
      e('p1', 'w', d(2, 9), d(2, 10)), // prev week: 1h
      e('c1', 'w', d(9, 9), d(9, 11)), // this week: 2h → +100%
    ];
    expect(getStatsInsight('week', now, entries, null, cats, now)).toBe(
      'Productive time is up 100% vs prev week, best hours 09:00–11:00',
    );
  });
  it('still shows best hours when there is nothing to compare', () => {
    const entries = [e('c1', 'w', d(9, 14), d(9, 16))];
    expect(getStatsInsight('week', now, entries, null, cats, now)).toBe('Best hours 14:00–16:00');
  });
  it('returns null without productive time', () => {
    expect(getStatsInsight('week', now, [e('x', 'g', d(9, 9), d(9, 11))], null, cats, now)).toBeNull();
  });
});
