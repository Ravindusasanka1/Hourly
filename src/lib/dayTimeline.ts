/** Pure helpers for the thin "today" strip on the Timer screen. */
import { addHours, startOfHour } from 'date-fns';
import type { ActiveTimer, Entry } from '../types';
import { MS_PER_HOUR, getDayRange, overlapMs } from './time';

export interface TimelineSegment {
  categoryId: string;
  start: number;
  end: number;
  running: boolean;
}

export interface DayTimeline {
  /** Visible window, aligned to whole hours and at least MIN_WINDOW_HOURS long. */
  windowStart: number;
  windowEnd: number;
  segments: TimelineSegment[];
  trackedMs: number;
  /** Position of "now" inside the window, 0..1. */
  nowFraction: number;
}

const MIN_WINDOW_HOURS = 6;

/**
 * Today's entries (plus the running timer, ending at `now`) clipped to today,
 * with a window that starts at the first tracked hour and ends at the next
 * whole hour after `now`, so the strip never looks empty early in the day.
 */
export function buildDayTimeline(
  entries: readonly Entry[],
  activeTimer: ActiveTimer,
  now: number,
): DayTimeline {
  const { start: dayStart, end: dayEnd } = getDayRange(now);

  const segments: TimelineSegment[] = [];
  for (const e of entries) {
    if (overlapMs(e.start, e.end, dayStart, dayEnd) <= 0) continue;
    segments.push({
      categoryId: e.categoryId,
      start: Math.max(e.start, dayStart),
      end: Math.min(e.end, dayEnd),
      running: false,
    });
  }
  if (activeTimer && now > activeTimer.startedAt && overlapMs(activeTimer.startedAt, now, dayStart, dayEnd) > 0) {
    segments.push({
      categoryId: activeTimer.categoryId,
      start: Math.max(activeTimer.startedAt, dayStart),
      end: Math.min(now, dayEnd),
      running: true,
    });
  }
  segments.sort((a, b) => a.start - b.start);

  const firstStart = segments.length > 0 ? segments[0].start : now;
  let windowStart = Math.max(dayStart, startOfHour(firstStart).getTime());
  let windowEnd = Math.min(dayEnd, addHours(startOfHour(now), 1).getTime());
  if (windowEnd - windowStart < MIN_WINDOW_HOURS * MS_PER_HOUR) {
    windowEnd = Math.min(dayEnd, windowStart + MIN_WINDOW_HOURS * MS_PER_HOUR);
    windowStart = Math.max(dayStart, Math.min(windowStart, windowEnd - MIN_WINDOW_HOURS * MS_PER_HOUR));
  }

  const trackedMs = segments.reduce((sum, s) => sum + (s.end - s.start), 0);
  const span = windowEnd - windowStart;
  const nowFraction = span > 0 ? Math.min(1, Math.max(0, (now - windowStart) / span)) : 0;

  return { windowStart, windowEnd, segments, trackedMs, nowFraction };
}
