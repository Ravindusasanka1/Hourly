import { format } from 'date-fns';
import { buildDayTimeline } from '../lib/dayTimeline';
import { formatDuration } from '../lib/time';
import type { ActiveTimer, Category, Entry } from '../types';

interface DayTimelineProps {
  entries: readonly Entry[];
  activeTimer: ActiveTimer;
  categories: readonly Category[];
  now: number;
}

/** A thin strip of today's entries in category colors, with a marker for now. */
export function DayTimeline({ entries, activeTimer, categories, now }: DayTimelineProps) {
  const t = buildDayTimeline(entries, activeTimer, now);
  const span = t.windowEnd - t.windowStart;
  const colorOf = (id: string) => categories.find((c) => c.id === id)?.color ?? '#77746c';
  const nameOf = (id: string) => categories.find((c) => c.id === id)?.name ?? 'Unknown';

  const summary =
    t.segments.length === 0
      ? 'Nothing tracked today'
      : `Today: ${t.segments
          .map((s) => `${nameOf(s.categoryId)} ${format(s.start, 'HH:mm')} to ${format(s.end, 'HH:mm')}`)
          .join(', ')}`;

  return (
    <section aria-label="Today" className="space-y-2">
      <div className="flex items-baseline justify-between px-0.5">
        <h2 className="text-sm font-medium text-slate-500 dark:text-slate-400">Today</h2>
        <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
          {formatDuration(t.trackedMs)}
        </span>
      </div>
      <div
        role="img"
        aria-label={summary}
        className="relative h-3 overflow-hidden rounded-md bg-slate-900/8 dark:bg-white/10"
      >
        {t.segments.map((s, i) => (
          <span
            key={`${s.start}-${i}`}
            className="absolute inset-y-0 min-w-[2px]"
            style={{
              left: `${((s.start - t.windowStart) / span) * 100}%`,
              width: `${((s.end - s.start) / span) * 100}%`,
              backgroundColor: colorOf(s.categoryId),
            }}
          />
        ))}
        <span
          className="absolute inset-y-0 w-px bg-slate-900 dark:bg-white"
          style={{ left: `${t.nowFraction * 100}%` }}
        />
      </div>
      <div className="flex justify-between px-0.5 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
        <span>{format(t.windowStart, 'HH:mm')}</span>
        <span>{format(t.windowEnd, 'HH:mm') === '00:00' ? '24:00' : format(t.windowEnd, 'HH:mm')}</span>
      </div>
    </section>
  );
}
