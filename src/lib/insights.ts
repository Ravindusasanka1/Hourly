/** One-line, plain-language insight for the Stats page. Pure, no React. */
import { addHours, startOfHour } from 'date-fns';
import type { ActiveTimer, Category, Entry } from '../types';
import {
  type StatsPeriod,
  MS_PER_MINUTE,
  calculateStatsSummary,
  formatComparisonPeriodLabel,
  getPeriodRange,
  shiftPeriod,
} from './time';

/** Minimum productive time in the busiest window before we name "best hours". */
const MIN_BEST_WINDOW_MS = 30 * MS_PER_MINUTE;
const WINDOW_HOURS = 2;

/** Productive milliseconds per hour of day (0..23) inside [rangeStart, rangeEnd). */
export function productiveMsByHour(
  entries: readonly Entry[],
  activeTimer: ActiveTimer,
  categories: readonly Category[],
  rangeStart: number,
  rangeEnd: number,
  now: number,
): number[] {
  const productive = new Set(categories.filter((c) => c.type === 'productive').map((c) => c.id));
  const bins = new Array<number>(24).fill(0);

  const add = (start: number, end: number) => {
    let cursor = Math.max(start, rangeStart);
    const stop = Math.min(end, rangeEnd);
    while (cursor < stop) {
      const next = Math.min(stop, addHours(startOfHour(cursor), 1).getTime());
      bins[new Date(cursor).getHours()] += next - cursor;
      cursor = next;
    }
  };

  for (const e of entries) if (productive.has(e.categoryId)) add(e.start, e.end);
  if (activeTimer && productive.has(activeTimer.categoryId) && now > activeTimer.startedAt) {
    add(activeTimer.startedAt, now);
  }
  return bins;
}

/** Start hour of the busiest two-hour window, or null if there is too little data. */
export function bestHourWindow(bins: readonly number[]): number | null {
  let bestStart = -1;
  let best = 0;
  for (let h = 0; h <= 24 - WINDOW_HOURS; h++) {
    let sum = 0;
    for (let k = 0; k < WINDOW_HOURS; k++) sum += bins[h + k];
    if (sum > best) {
      best = sum;
      bestStart = h;
    }
  }
  return best >= MIN_BEST_WINDOW_MS ? bestStart : null;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function getStatsInsight(
  period: StatsPeriod,
  referenceDate: number,
  entries: readonly Entry[],
  activeTimer: ActiveTimer,
  categories: readonly Category[],
  now: number,
): string | null {
  const range = getPeriodRange(period, referenceDate);
  const prevRange = getPeriodRange(period, shiftPeriod(period, referenceDate, -1));
  const current = calculateStatsSummary(entries, activeTimer, categories, range.start, range.end, now);
  const previous = calculateStatsSummary(entries, activeTimer, categories, prevRange.start, prevRange.end, now);
  if (current.productiveMs <= 0) return null;

  const parts: string[] = [];
  if (previous.productiveMs > 0) {
    const pct = Math.round(((current.productiveMs - previous.productiveMs) / previous.productiveMs) * 100);
    const label = formatComparisonPeriodLabel(period);
    if (pct === 0) parts.push(`Productive time is the same ${label}`);
    else parts.push(`Productive time is ${pct > 0 ? 'up' : 'down'} ${Math.abs(pct)}% ${label}`);
  }

  const best = bestHourWindow(productiveMsByHour(entries, activeTimer, categories, range.start, range.end, now));
  if (best !== null) {
    parts.push(`${parts.length > 0 ? 'best' : 'Best'} hours ${pad(best)}:00–${pad(best + WINDOW_HOURS)}:00`);
  }
  return parts.length > 0 ? parts.join(', ') : null;
}
