import { useRef, useState, type PointerEvent } from 'react';
import { buildDayTimeline, segmentAtTime, totalsByCategory } from '../lib/dayTimeline';
import { formatDuration } from '../lib/time';
import type { ActiveTimer, Category, Entry } from '../types';

interface DayTimelineProps {
  entries: readonly Entry[];
  activeTimer: ActiveTimer;
  categories: readonly Category[];
  now: number;
}

/** Pointer slack, in CSS pixels, so thin segments are still easy to hit. */
const HIT_SLACK_PX = 6;

/** A thin strip of today's entries in category colors, with a marker for now. */
export function DayTimeline({ entries, activeTimer, categories, now }: DayTimelineProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<{ categoryId: string; at: number } | null>(null);

  const t = buildDayTimeline(entries, activeTimer, now);
  const span = t.windowEnd - t.windowStart;
  const totals = totalsByCategory(t.segments);
  const colorOf = (id: string) => categories.find((c) => c.id === id)?.color ?? '#77746c';
  const nameOf = (id: string) => categories.find((c) => c.id === id)?.name ?? 'Unknown';

  const summary =
    totals.length === 0
      ? 'Nothing tracked today'
      : `Today: ${totals
          .map((c) => `${nameOf(c.categoryId)} ${formatDuration(c.ms)}, ${Math.round(c.share)}%`)
          .join('; ')}`;

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const rect = barRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const fraction = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const slackMs = (HIT_SLACK_PX / rect.width) * span;
    const seg = segmentAtTime(t.segments, t.windowStart + fraction * span, slackMs);
    setHovered(seg ? { categoryId: seg.categoryId, at: (seg.start + seg.end) / 2 } : null);
  };

  const active = hovered ? totals.find((c) => c.categoryId === hovered.categoryId) : undefined;
  // Keep the tooltip inside the strip's width.
  const tipLeft = hovered ? Math.min(82, Math.max(18, ((hovered.at - t.windowStart) / span) * 100)) : 0;

  return (
    <section aria-label="Today" className="space-y-2">
      <div className="flex items-baseline justify-between px-0.5">
        <h2 className="text-sm font-medium text-slate-500 dark:text-slate-400">Today</h2>
        <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
          {formatDuration(t.trackedMs)}
        </span>
      </div>

      <div
        className="relative -my-2 py-2"
        onPointerEnter={point}
        onPointerMove={point}
        onPointerDown={point}
        onPointerLeave={() => setHovered(null)}
      >
        {active && hovered && (
          <div
            role="tooltip"
            className="animate-fade-in pointer-events-none absolute bottom-full z-10 mb-1 -translate-x-1/2 rounded-lg border border-slate-900/10 bg-white px-3 py-2 text-xs whitespace-nowrap dark:border-white/10 dark:bg-slate-900"
            style={{ left: `${tipLeft}%` }}
          >
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: colorOf(active.categoryId) }} />
              <span className="text-slate-700 dark:text-slate-200">{nameOf(active.categoryId)}</span>
              <span className="font-mono tabular-nums">{formatDuration(active.ms)}</span>
              <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
                {Math.round(active.share)}%
              </span>
            </span>
          </div>
        )}

        <div
          ref={barRef}
          role="img"
          aria-label={summary}
          className="relative h-3 overflow-hidden rounded-md bg-slate-900/8 dark:bg-white/10"
        >
          {t.segments.map((s, i) => (
            <span
              key={`${s.start}-${i}`}
              className="absolute inset-y-0 min-w-[2px] transition-opacity duration-150"
              style={{
                left: `${((s.start - t.windowStart) / span) * 100}%`,
                width: `${((s.end - s.start) / span) * 100}%`,
                backgroundColor: colorOf(s.categoryId),
                opacity: hovered && hovered.categoryId !== s.categoryId ? 0.35 : 1,
              }}
            />
          ))}
          <span
            className="absolute inset-y-0 w-px bg-slate-900 dark:bg-white"
            style={{ left: `${t.nowFraction * 100}%` }}
          />
        </div>
      </div>

      <div
        aria-hidden="true"
        className="flex justify-between px-0.5 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400"
      >
        {['00', '06', '12', '18', '24'].map((h) => (
          <span key={h}>{h}</span>
        ))}
      </div>
    </section>
  );
}
