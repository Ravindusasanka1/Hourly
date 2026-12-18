import type { CategoryButtonView } from '../lib/timerView';

interface CategoryButtonProps {
  view: CategoryButtonView;
  onTap: (id: string) => void;
}

export function CategoryButton({ view, onTap }: CategoryButtonProps) {
  return (
    <button
      id={`category-btn-${view.id}`}
      type="button"
      aria-pressed={view.isRunning}
      onClick={() => onTap(view.id)}
      className={`group relative flex min-h-20 flex-col items-start justify-between overflow-hidden rounded-xl border p-4 text-left transition-colors duration-150 active:scale-[0.98] ${
        view.isRunning
          ? 'border-transparent text-white'
          : 'border-slate-900/10 bg-white hover:border-slate-900/25 dark:border-white/10 dark:bg-slate-900 dark:hover:border-white/25'
      }`}
      style={
        view.isRunning
          ? { backgroundColor: view.color }
          : undefined
      }
    >
      <span className="flex w-full items-center gap-2">
        <span
          className={`h-3 w-3 shrink-0 rounded-full ${view.isRunning ? 'bg-white' : ''}`}
          style={view.isRunning ? undefined : { backgroundColor: view.color }}
        />
        <span className="truncate font-medium">{view.name}</span>
      </span>
      <span
        className={`mt-2 font-mono text-xs tabular-nums ${view.isRunning ? 'text-white/85' : 'text-slate-500 dark:text-slate-400'}`}
      >
        {view.todayLabel} today
      </span>
      {view.dailyGoalMinutes !== undefined && (
        <div className="mt-2 w-full">
          <div className="h-1 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
            <div
              className={`h-full transition-[width] duration-200 ${view.isRunning ? 'bg-white' : 'bg-goal'}`}
              style={{ width: `${Math.min(100, Math.round((view.dailyGoalProgress ?? 0) * 100))}%` }}
            />
          </div>
        </div>
      )}
    </button>
  );
}
