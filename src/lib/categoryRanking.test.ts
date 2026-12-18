import { describe, expect, it } from 'vitest';
import { barChartTitle, rankCategories } from './categoryRanking';
import type { Category } from '../types';

const c = (id: string, name: string): Category => ({ id, name, color: '#000', type: 'productive', archived: false });

describe('rankCategories', () => {
  it('sorts by time, drops empty categories and computes shares', () => {
    const rows = rankCategories([c('a', 'Work'), c('b', 'Study'), c('x', 'Break')], { a: 3000, b: 1000 });
    expect(rows.map((r) => r.id)).toEqual(['a', 'b']);
    expect(rows[0].share).toBe(75);
    expect(rows[1].share).toBe(25);
  });
  it('breaks ties by name', () => {
    const rows = rankCategories([c('a', 'Work'), c('b', 'Art')], { a: 10, b: 10 });
    expect(rows.map((r) => r.name)).toEqual(['Art', 'Work']);
  });
  it('is empty without data', () => expect(rankCategories([c('a', 'Work')], {})).toEqual([]));
});

describe('barChartTitle', () => {
  it('matches the bins of each period', () => {
    expect(barChartTitle('day')).toBe('Time by hour');
    expect(barChartTitle('week')).toBe('Time by day');
    expect(barChartTitle('year')).toBe('Time by month');
  });
});
