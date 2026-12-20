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

export interface CategoryTimelineTotal {
  categoryId: string;
  ms: number;
  /** 0..100 share of today's tracked time */
  share: number;
}

/** Tracked time per category today, biggest first, with each one's share of the total. */
export function totalsByCategory(segments: readonly TimelineSegment[]): CategoryTimelineTotal[] {
  const byCat = new Map<string, number>();
  for (const s of segments) byCat.set(s.categoryId, (byCat.get(s.categoryId) ?? 0) + (s.end - s.start));
  const total = [...byCat.values()].reduce((a, b) => a + b, 0);
  return [...byCat.entries()]
    .map(([categoryId, ms]) => ({ categoryId, ms, share: total > 0 ? (ms / total) * 100 : 0 }))
    .sort((a, b) => b.ms - a.ms);
}

/**
 * The segment under a time on the strip, or the nearest one within `toleranceMs`
 * (segments can be only a few pixels wide, so the pointer gets some slack).
 */
export function segmentAtTime(
  segments: readonly TimelineSegment[],
  time: number,
  toleranceMs: number,
): TimelineSegment | null {
  let best: TimelineSegment | null = null;
  let bestDistance = Infinity;
  for (const s of segments) {
    const distance = time < s.start ? s.start - time : time > s.end ? time - s.end : 0;
    if (distance < bestDistance) {
      best = s;
      bestDistance = distance;
    }
  }
  return best && bestDistance <= toleranceMs ? best : null;
}
