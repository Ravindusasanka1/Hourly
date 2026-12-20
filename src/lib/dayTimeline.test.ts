import { describe, expect, it } from 'vitest';
import { buildDayTimeline } from './dayTimeline';
import { MS_PER_HOUR, MS_PER_MINUTE } from './time';

const day = new Date(2026, 5, 10, 0, 0, 0).getTime();
const at = (h: number, m = 0) => day + h * MS_PER_HOUR + m * MS_PER_MINUTE;
const entry = (id: string, cat: string, start: number, end: number) => ({ id, categoryId: cat, start, end });

describe('buildDayTimeline', () => {
  it('clips entries to today and ignores other days', () => {
    const t = buildDayTimeline(
      [entry('a', 'w', at(-2), at(9, 30)), entry('b', 'w', at(-30), at(-29))],
      null,
      at(12),
    );
    expect(t.segments).toHaveLength(1);
    expect(t.segments[0].start).toBe(at(0));
    expect(t.trackedMs).toBe(9.5 * MS_PER_HOUR);
  });

  it('adds the running timer ending at now', () => {
    const t = buildDayTimeline([], { categoryId: 'w', startedAt: at(9) }, at(10, 20));
    expect(t.segments).toEqual([{ categoryId: 'w', start: at(9), end: at(10, 20), running: true }]);
  });

  it('always spans the whole day', () => {
    const t = buildDayTimeline([entry('a', 'w', at(9, 15), at(9, 45))], null, at(10, 5));
    expect(t.windowStart).toBe(at(0));
    expect(t.windowEnd).toBe(at(24));
    expect(t.nowFraction).toBeCloseTo((10 + 5 / 60) / 24, 5);
  });
});

import { segmentAtTime, totalsByCategory } from './dayTimeline';

describe('totalsByCategory', () => {
  it('sums per category, sorts by time and computes shares of tracked time', () => {
    const segs = [
      { categoryId: 'w', start: at(9), end: at(10), running: false },
      { categoryId: 's', start: at(10), end: at(10, 20), running: false },
      { categoryId: 'w', start: at(11), end: at(12), running: false },
    ];
    const totals = totalsByCategory(segs);
    expect(totals.map((t) => t.categoryId)).toEqual(['w', 's']);
    expect(totals[0].ms).toBe(2 * MS_PER_HOUR);
    expect(totals[0].share).toBeCloseTo(85.714, 2);
    expect(totals[0].share + totals[1].share).toBeCloseTo(100, 5);
  });
  it('is empty without segments', () => expect(totalsByCategory([])).toEqual([]));
});

describe('segmentAtTime', () => {
  const segs = [
    { categoryId: 'w', start: at(9), end: at(10), running: false },
    { categoryId: 's', start: at(12), end: at(12, 5), running: false },
  ];
  it('finds the segment containing the time', () => expect(segmentAtTime(segs, at(9, 30), 0)?.categoryId).toBe('w'));
  it('allows slack for thin segments', () => {
    expect(segmentAtTime(segs, at(12, 20), 30 * MS_PER_MINUTE)?.categoryId).toBe('s');
    expect(segmentAtTime(segs, at(12, 20), 5 * MS_PER_MINUTE)).toBeNull();
  });
  it('returns null on an empty strip', () => expect(segmentAtTime([], at(9), 1e9)).toBeNull());
});
