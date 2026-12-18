/** Pure filtering for the History screen. */
import { startOfDay } from 'date-fns';
import type { Category, Entry } from '../types';
import type { DayGroup } from './time';

export interface HistoryFilter {
  query: string;
  /** null = all categories */
  categoryId: string | null;
}

export const EMPTY_FILTER: HistoryFilter = { query: '', categoryId: null };

export function isFilterActive(f: HistoryFilter): boolean {
  return f.query.trim() !== '' || f.categoryId !== null;
}

/** Matches the note text or the category name, case-insensitive. */
export function filterEntries(
  entries: readonly Entry[],
  categories: readonly Category[],
  filter: HistoryFilter,
): Entry[] {
  const q = filter.query.trim().toLocaleLowerCase();
  const names = new Map(categories.map((c) => [c.id, c.name.toLocaleLowerCase()]));
  return entries.filter((e) => {
    if (filter.categoryId && e.categoryId !== filter.categoryId) return false;
    if (!q) return true;
    return (e.note ?? '').toLocaleLowerCase().includes(q) || (names.get(e.categoryId) ?? '').includes(q);
  });
}

/**
 * The day group to scroll to for a picked date ("YYYY-MM-DD"): that day if it has
 * entries, otherwise the nearest earlier day, otherwise the oldest one.
 * Groups are newest first.
 */
export function findJumpTarget(groups: readonly DayGroup[], dateValue: string): DayGroup | null {
  if (groups.length === 0) return null;
  const [y, m, d] = dateValue.split('-').map(Number);
  if (!y || !m || !d) return null;
  const picked = startOfDay(new Date(y, m - 1, d)).getTime();
  return groups.find((g) => g.dayStart <= picked) ?? groups[groups.length - 1];
}
