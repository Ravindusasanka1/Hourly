import { useRef } from 'react';

interface TimerRingProps {
  fraction: number;
  color: string | null;
  goalReached: boolean;
  isRunning: boolean;
  clock: string;
  categoryName: string | null;
  goalLabel: string | null;
}

const SIZE = 280;
const STROKE = 12;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const TICK_R_OUT = RADIUS - STROKE / 2 - 10;
/** 60 ticks inside the ring; every fifth is longer, like a stopwatch face. */
const TICKS = Array.from({ length: 60 }, (_, i) => {
  const major = i % 5 === 0;
  const a = (i / 60) * 2 * Math.PI;
  const r2 = TICK_R_OUT - (major ? 10 : 5);
  const c = SIZE / 2;
  return { i, major, x1: c + TICK_R_OUT * Math.cos(a), y1: c + TICK_R_OUT * Math.sin(a), x2: c + r2 * Math.cos(a), y2: c + r2 * Math.sin(a) };
});
const GOAL_COLOR = 'var(--color-goal)';
const C = SIZE / 2;

/** Total seconds from an "H:MM:SS" style clock string. */
function clockSeconds(clock: string): number {
  return clock.split(':').reduce((acc, part) => acc * 60 + (Number(part) || 0), 0);
}

/** Large SVG progress ring using stroke-dasharray / stroke-dashoffset. */
export function TimerRing({ fraction, color, goalReached, isRunning, clock, categoryName, goalLabel }: TimerRingProps) {
  const stroke = goalReached ? GOAL_COLOR : (color ?? 'transparent');
  const seconds = isRunning ? clockSeconds(clock) : 0;
  const inMinute = seconds % 60;

  // The sweep marker turns by total seconds so it never rewinds at the minute.
  // After a long gap (tab was hidden) jump straight to the new angle instead of spinning.
  const lastSeconds = useRef(seconds);
  const jumped = Math.abs(seconds - lastSeconds.current) > 2;
  lastSeconds.current = seconds;
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[280px]">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="relative h-full w-full -rotate-90" role="img" aria-label="Timer progress">
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          className="stroke-slate-900/10 dark:stroke-white/10"
        />
        {TICKS.map((t) => (
          <line
            key={t.i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            strokeWidth={t.major ? 1.5 : 1}
            className="stroke-slate-400/70 dark:stroke-white/25"
          />
        ))}
        {isRunning &&
          TICKS.map((t) => (
            <line
              key={`lit-${t.i}`}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={stroke}
              strokeWidth={t.major ? 1.5 : 1}
              strokeLinecap="round"
              style={{ opacity: t.i <= inMinute ? 0.9 : 0, transition: 'opacity 240ms var(--ease-out-soft)' }}
            />
          ))}
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={stroke}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
          style={{ transition: 'stroke-dashoffset 1s linear, stroke 200ms ease' }}
        />
      </svg>
      {isRunning && (
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          aria-hidden="true"
        >
          <g
            style={{
              transformOrigin: `${C}px ${C}px`,
              transform: `rotate(${seconds * 6}deg)`,
              transition: jumped ? 'none' : 'transform 1s linear',
            }}
          >
            <line x1={C + TICK_R_OUT + 2} y1={C} x2={C + TICK_R_OUT - 16} y2={C} stroke={stroke} strokeWidth={2} strokeLinecap="round" />
          </g>
        </svg>
      )}
      <div className="absolute inset-0 flex flex-col items-center justify-center px-10 text-center">
        {isRunning ? (
          <>
            <span id="timer-clock" aria-label={clock} className="font-mono text-[40px] leading-none font-medium whitespace-nowrap tabular-nums">
              {clock.split('').map((ch, i, all) => (
                // Keyed by position + glyph: only the digits that change replay the roll-in.
                <span key={`${all.length - i}-${ch}`} aria-hidden="true" className="animate-digit-in inline-block">
                  {ch}
                </span>
              ))}
            </span>
            <span className="mt-3 flex max-w-full items-center gap-2 truncate text-base text-slate-600 dark:text-slate-300">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color ?? undefined }} />
              <span className="truncate">{categoryName}</span>
            </span>
            {goalReached ? (
              <span className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                Goal reached
              </span>
            ) : (
              goalLabel && <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">Goal {goalLabel}</span>
            )}
          </>
        ) : (
          <span className="text-base text-slate-500 dark:text-slate-400">Pick a category</span>
        )}
      </div>
    </div>
  );
}
