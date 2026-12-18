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

  it('keeps a minimum window and starts at the first tracked hour', () => {
    const t = buildDayTimeline([entry('a', 'w', at(9, 15), at(9, 45))], null, at(10, 5));
    expect(t.windowStart).toBe(at(9));
    expect(t.windowEnd - t.windowStart).toBe(6 * MS_PER_HOUR);
    expect(t.nowFraction).toBeGreaterThan(0);
    expect(t.nowFraction).toBeLessThan(1);
  });

  it('stays inside the day late in the evening', () => {
    const t = buildDayTimeline([entry('a', 'w', at(22), at(23, 30))], null, at(23, 45));
    expect(t.windowEnd).toBe(at(24));
    expect(t.windowStart).toBe(at(18));
  });
});
