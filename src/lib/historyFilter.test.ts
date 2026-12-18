import { describe, expect, it } from 'vitest';
import { filterEntries, findJumpTarget, isFilterActive } from './historyFilter';
import type { Category } from '../types';
import type { DayGroup } from './time';

const cats: Category[] = [
  { id: 'w', name: 'Work', color: '#000', type: 'productive', archived: false },
  { id: 's', name: 'Study', color: '#111', type: 'productive', archived: false },
];
const entries = [
  { id: '1', categoryId: 'w', start: 0, end: 1, note: 'Quarterly report' },
  { id: '2', categoryId: 's', start: 2, end: 3, note: 'Algebra' },
  { id: '3', categoryId: 's', start: 4, end: 5 },
];

describe('filterEntries', () => {
  it('matches note text case-insensitively', () => {
    expect(filterEntries(entries, cats, { query: 'REPORT', categoryId: null }).map((e) => e.id)).toEqual(['1']);
  });
  it('matches category names', () => {
    expect(filterEntries(entries, cats, { query: 'stud', categoryId: null }).map((e) => e.id)).toEqual(['2', '3']);
  });
  it('combines query and category', () => {
    expect(filterEntries(entries, cats, { query: 'alg', categoryId: 's' }).map((e) => e.id)).toEqual(['2']);
    expect(filterEntries(entries, cats, { query: 'alg', categoryId: 'w' })).toEqual([]);
  });
  it('reports whether a filter is active', () => {
    expect(isFilterActive({ query: '  ', categoryId: null })).toBe(false);
    expect(isFilterActive({ query: '', categoryId: 'w' })).toBe(true);
  });
});

describe('findJumpTarget', () => {
  const g = (y: number, m: number, d: number): DayGroup => ({ dayStart: new Date(y, m - 1, d).getTime(), entries: [], totalMs: 0 });
  const groups = [g(2026, 6, 10), g(2026, 6, 5), g(2026, 5, 1)];
  it('picks the exact day', () => expect(findJumpTarget(groups, '2026-06-05')).toBe(groups[1]));
  it('falls back to the nearest earlier day', () => expect(findJumpTarget(groups, '2026-06-08')).toBe(groups[1]));
  it('falls back to the oldest day when the date is before everything', () => expect(findJumpTarget(groups, '2020-01-01')).toBe(groups[2]));
  it('handles empty and bad input', () => {
    expect(findJumpTarget([], '2026-06-05')).toBeNull();
    expect(findJumpTarget(groups, '')).toBeNull();
  });
});
