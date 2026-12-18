/** Pure helpers for the thin "today" strip on the Timer screen. */
import type { ActiveTimer, Entry } from '../types';
import { getDayRange, overlapMs } from './time';

export interface TimelineSegment {
  categoryId: string;
  start: number;
  end: number;
  running: boolean;
}

export interface DayTimeline {
  /** The whole local day: midnight to midnight. */
  windowStart: number;
  windowEnd: number;
  segments: TimelineSegment[];
  trackedMs: number;
  /** Position of "now" inside the window, 0..1. */
  nowFraction: number;
}

/**
 * Today's entries (plus the running timer, ending at `now`) clipped to today,
 * on a fixed 24 hour scale so positions mean the same thing all day.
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

  const windowStart = dayStart;
  const windowEnd = dayEnd;

  const trackedMs = segments.reduce((sum, s) => sum + (s.end - s.start), 0);
  const span = windowEnd - windowStart;
  const nowFraction = span > 0 ? Math.min(1, Math.max(0, (now - windowStart) / span)) : 0;

  return { windowStart, windowEnd, segments, trackedMs, nowFraction };
}
