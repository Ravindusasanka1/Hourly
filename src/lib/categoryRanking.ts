import type { Category } from '../types';

export interface CategoryRow {
  id: string;
  name: string;
  color: string;
  ms: number;
  /** 0..100 share of total tracked time */
  share: number;
}

/** Categories with tracked time, biggest first. Ties break by name for a stable order. */
export function rankCategories(
  categories: readonly Category[],
  totals: Readonly<Record<string, number>>,
): CategoryRow[] {
  const total = Object.values(totals).reduce((sum, ms) => sum + ms, 0);
  return categories
    .filter((c) => (totals[c.id] ?? 0) > 0)
    .map((c) => ({
      id: c.id,
      name: c.name,
      color: c.color,
      ms: totals[c.id],
      share: total > 0 ? (totals[c.id] / total) * 100 : 0,
    }))
    .sort((a, b) => b.ms - a.ms || a.name.localeCompare(b.name));
}

/** Title of the main chart for a period, matching its bins. */
export function barChartTitle(period: 'day' | 'week' | 'month' | 'year'): string {
  switch (period) {
    case 'day':
      return 'Time by hour';
    case 'week':
    case 'month':
      return 'Time by day';
    case 'year':
      return 'Time by month';
  }
}
