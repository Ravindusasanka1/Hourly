import { useState } from 'react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  type TooltipItem,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { ChevronLeftIcon, ChevronRightIcon } from '../components/icons';
import { useChartTheme } from '../hooks/useChartTheme';
import { useNow } from '../hooks/useNow';
import { barChartTitle, rankCategories } from '../lib/categoryRanking';
import { getStatsInsight } from '../lib/insights';
import {
  calculateStatsSummary,
  calculateTrendComparison,
  canNavigateNext,
  formatDuration,
  formatPeriodLabel,
  getBarBins,
  getPeriodRange,
  getTrendSeries,
  MS_PER_HOUR,
  shiftPeriod,
  type StatsPeriod,
  type TrendFilter,
} from '../lib/time';
import { useAppStore } from '../store/useAppStore';

ChartJS.register(
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Filler,
  Title,
);

const PERIODS: readonly { value: StatsPeriod; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

export function StatsPage() {
  const now = useNow();
  const categories = useAppStore((s) => s.categories);
  const entries = useAppStore((s) => s.entries);
  const activeTimer = useAppStore((s) => s.activeTimer);

  const [period, setPeriod] = useState<StatsPeriod>('day');
  const [referenceDate, setReferenceDate] = useState<number>(now);
  const [trendFilter, setTrendFilter] = useState<TrendFilter>({ kind: 'type' });

  const handlePeriodChange = (nextPeriod: StatsPeriod) => {
    setPeriod(nextPeriod);
    setReferenceDate(now);
  };

  const handlePrev = () => {
    setReferenceDate((prev) => shiftPeriod(period, prev, -1));
  };

  const handleNext = () => {
    if (canNavigateNext(period, referenceDate, now)) {
      setReferenceDate((prev) => shiftPeriod(period, prev, 1));
    }
  };

  const { start: rangeStart, end: rangeEnd } = getPeriodRange(period, referenceDate);
  const summary = calculateStatsSummary(entries, activeTimer, categories, rangeStart, rangeEnd, now);
  const bins = getBarBins(period, referenceDate, entries, activeTimer, now);
  const periodLabel = formatPeriodLabel(period, referenceDate, now);

  // Ensure selected category filter stays valid if category is removed
  const effectiveTrendFilter: TrendFilter =
    trendFilter.kind === 'category' && !categories.some((c) => c.id === trendFilter.categoryId)
      ? { kind: 'all' }
      : trendFilter;

  const trendSeries = getTrendSeries(effectiveTrendFilter, bins, categories, period);
  const trendComparison = calculateTrendComparison(
    effectiveTrendFilter,
    period,
    referenceDate,
    entries,
    activeTimer,
    categories,
    now,
  );

  const hasData = summary.totalMs > 0 || trendComparison.previousMs > 0;
  const insight = getStatsInsight(period, referenceDate, entries, activeTimer, categories, now);

  // Categories available in filter chips (non-archived or having data in the current period)
  const selectableCategories = categories.filter(
    (c) => !c.archived || (summary.categoryTotals[c.id] ?? 0) > 0,
  );

  // Active or represented categories for doughnut chart
  const activeCategoriesWithData = categories.filter((c) => (summary.categoryTotals[c.id] ?? 0) > 0);

  const theme = useChartTheme();
  const rows = rankCategories(categories, summary.categoryTotals);

  const seriesColor = (ds: { color: string }, i: number) =>
    effectiveTrendFilter.kind === 'type' ? (i === 0 ? theme.accent : theme.neutrals[i - 1] ?? theme.text) : ds.color;

  const tooltip = {
    backgroundColor: theme.surface,
    titleColor: theme.text,
    bodyColor: theme.tooltipText,
    borderColor: theme.grid,
    borderWidth: 1,
    cornerRadius: 8,
    padding: 10,
    boxWidth: 8,
    boxHeight: 8,
    usePointStyle: true,
    titleFont: { family: theme.font, size: 11 },
    bodyFont: { family: theme.font, size: 11 },
  };

  const maxTicksX = period === 'day' ? 6 : period === 'month' ? 7 : 12;

  const formatYAxisTick = (value: string | number) => {
    const num = Number(value);
    if (num === 0) return '0';
    if (num >= 1) return `${Number(num.toFixed(1))}h`;
    return `${Math.round(num * 60)}m`;
  };

  const axes = (stacked: boolean) => ({
    x: {
      stacked,
      grid: { display: false },
      border: { display: false },
      ticks: {
        color: theme.text,
        font: { family: theme.font, size: 11 },
        maxRotation: 0,
        autoSkip: true,
        maxTicksLimit: maxTicksX,
      },
    },
    y: {
      stacked,
      beginAtZero: true,
      suggestedMax: 1,
      grid: { color: theme.grid },
      border: { display: false },
      ticks: {
        color: theme.text,
        font: { family: theme.font, size: 11 },
        maxTicksLimit: 5,
        callback: formatYAxisTick,
      },
    },
  });

  const lineData = {
    labels: trendSeries.labels,
    datasets: [
      ...trendSeries.datasets.map((ds, i) => ({
        label: ds.label,
        data: ds.hoursData,
        borderColor: seriesColor(ds, i),
        backgroundColor: 'transparent',
        fill: false,
        tension: 0.35,
        borderWidth: i === 0 ? 2 : 1.5,
        pointRadius: 0,
        pointHoverRadius: 4,
        pointBackgroundColor: seriesColor(ds, i),
        pointBorderWidth: 0,
      })),
      ...(trendSeries.dailyGoalHours !== null
        ? [
            {
              label: 'Daily goal',
              data: trendSeries.labels.map(() => trendSeries.dailyGoalHours ?? 0),
              borderColor: theme.text,
              backgroundColor: 'transparent',
              borderDash: [4, 4],
              borderWidth: 1,
              pointRadius: 0,
              pointHoverRadius: 0,
              fill: false,
              tension: 0,
            },
          ]
        : []),
    ],
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index' as const, intersect: false },
    scales: axes(false),
    plugins: {
      legend: { display: false },
      tooltip: {
        ...tooltip,
        callbacks: {
          label: (context: TooltipItem<'line'>) =>
            ` ${context.dataset.label}: ${formatDuration(Math.round((context.parsed.y ?? 0) * MS_PER_HOUR))}`,
        },
      },
    },
  };

  const barData = {
    labels: bins.map((b) => b.label),
    datasets: activeCategoriesWithData.map((c) => ({
      label: c.name,
      data: bins.map((b) => Number(((b.categoryMs[c.id] ?? 0) / MS_PER_HOUR).toFixed(2))),
      backgroundColor: c.color,
      borderColor: theme.surface,
      borderWidth: 1,
      borderSkipped: false as const,
      stack: 'stack',
      borderRadius: 2,
      maxBarThickness: 28,
    })),
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: axes(true),
    plugins: {
      legend: { display: false },
      tooltip: {
        ...tooltip,
        callbacks: {
          label: (context: TooltipItem<'bar'>) =>
            ` ${context.dataset.label}: ${formatDuration(Math.round((context.parsed.y ?? 0) * MS_PER_HOUR))}`,
        },
      },
    },
  };

  const isDeltaGood =
    trendComparison.deltaMs === 0
      ? null
      : (trendComparison.deltaMs > 0 && trendComparison.increaseIsPositive) ||
        (trendComparison.deltaMs < 0 && !trendComparison.increaseIsPositive);

  return (
    <div className="space-y-6">
      <header className="pt-2 text-center">
        <h1 className="text-2xl font-medium">Stats</h1>
      </header>

      {/* Period Toggle */}
      <div className="flex justify-center">
        <div className="flex rounded-full bg-slate-900/8 p-1 dark:bg-white/10" role="tablist">
          {PERIODS.map((p) => {
            const active = period === p.value;
            return (
              <button
                key={p.value}
                id={`stats-period-${p.value}`}
                type="button"
                role="tab"
                aria-selected={active}
                className={`min-h-9 rounded-full px-4 text-xs font-medium transition ${
                  active
                    ? 'bg-white text-slate-900 dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
                onClick={() => handlePeriodChange(p.value)}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Prev / Next Period Navigation */}
      <div className="flex items-center justify-between px-2">
        <button
          id="stats-prev"
          type="button"
          className="btn-ghost h-9 w-9 rounded-full p-0"
          aria-label="Previous period"
          onClick={handlePrev}
        >
          <ChevronLeftIcon className="h-5 w-5" />
        </button>
        <h2 id="stats-period-label" className="text-base font-medium">
          {periodLabel}
        </h2>
        <button
          id="stats-next"
          type="button"
          className="btn-ghost h-9 w-9 rounded-full p-0"
          aria-label="Next period"
          disabled={!canNavigateNext(period, referenceDate, now)}
          onClick={handleNext}
        >
          <ChevronRightIcon className="h-5 w-5" />
        </button>
      </div>

      {!hasData ? (
        <div className="card p-8 text-center">
          <p className="font-medium">No tracked time in this period</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Start a timer or add an entry to see your stats and breakdown.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {insight && (
            <p id="stats-insight" className="px-1 text-sm text-slate-600 dark:text-slate-300">
              {insight}
            </p>
          )}

          {/* Summary */}
          <section aria-label="Summary" className="card p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Total tracked</p>
            <p className="mt-1 font-mono text-3xl font-medium tabular-nums">{formatDuration(summary.totalMs)}</p>
            <dl className="mt-4 grid grid-cols-3 gap-4 border-t border-slate-900/10 pt-4 dark:border-white/10">
              {[
                { label: 'Productive', dot: 'bg-emerald-600 dark:bg-emerald-500', ms: summary.productiveMs, note: `${Math.round(summary.productivePercent)}%` },
                { label: 'Wasted', dot: 'bg-rose-600 dark:bg-rose-500', ms: summary.wastedMs, note: `${Math.round(summary.wastedPercent)}%` },
                { label: 'Neutral', dot: 'bg-slate-400', ms: summary.neutralMs, note: 'excluded from %' },
              ].map((s) => (
                <div key={s.label}>
                  <dt className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className={`h-2 w-2 rounded-full ${s.dot}`} />
                    {s.label}
                  </dt>
                  <dd className="mt-1 font-mono text-base tabular-nums">{formatDuration(s.ms)}</dd>
                  <dd className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">{s.note}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Main chart: time per bin, stacked by category */}
          <section aria-label={barChartTitle(period)} className="card p-5">
            <h3 className="mb-4 text-sm font-medium text-slate-500 dark:text-slate-400">{barChartTitle(period)}</h3>
            <div className="h-64 w-full">
              <Bar data={barData} options={barOptions} />
            </div>
          </section>

          {/* Ranked categories */}
          <section aria-label="Categories" className="card p-5">
            <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Categories</h3>
            <ul className="mt-4 space-y-4">
              {rows.map((r) => (
                <li key={r.id}>
                  <div className="flex items-baseline gap-3 text-sm">
                    <span className="h-2 w-2 shrink-0 translate-y-[-1px] rounded-full" style={{ backgroundColor: r.color }} />
                    <span className="min-w-0 flex-1 truncate">{r.name}</span>
                    <span className="font-mono tabular-nums">{formatDuration(r.ms)}</span>
                    <span className="w-10 text-right font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {Math.round(r.share)}%
                    </span>
                  </div>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
                    <div className="h-full rounded-full" style={{ width: `${r.share}%`, backgroundColor: r.color }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Trend */}
          <section aria-label="Trend" className="card space-y-4 p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Trend</h3>
              <select
                id="trend-filter"
                aria-label="Trend subject"
                className="input min-h-9 w-auto max-w-[60%] py-0 text-sm"
                value={
                  effectiveTrendFilter.kind === 'category' ? `cat:${effectiveTrendFilter.categoryId}` : effectiveTrendFilter.kind
                }
                onChange={(e) => {
                  const v = e.target.value;
                  setTrendFilter(v === 'type' || v === 'all' ? { kind: v } : { kind: 'category', categoryId: v.slice(4) });
                }}
              >
                <option value="type">Productive and wasted</option>
                <option value="all">All categories</option>
                {selectableCategories.map((cat) => (
                  <option key={cat.id} value={`cat:${cat.id}`}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{trendComparison.subjectLabel}</p>
                <p className="font-mono text-xl tabular-nums">{formatDuration(trendComparison.currentMs)}</p>
              </div>
              <div className="text-right text-xs tabular-nums">
                {trendComparison.deltaMs === 0 ? (
                  <p className="text-slate-600 dark:text-slate-300">No change {trendComparison.comparisonPeriodLabel}</p>
                ) : (
                  <p
                    className={
                      isDeltaGood ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                    }
                  >
                    {trendComparison.deltaMs > 0 ? '+' : '−'}
                    {formatDuration(Math.abs(trendComparison.deltaMs))}
                    {trendComparison.deltaPercent !== null
                      ? ` (${trendComparison.deltaMs > 0 ? '+' : ''}${Math.round(trendComparison.deltaPercent)}%)`
                      : ''}{' '}
                    {trendComparison.comparisonPeriodLabel}
                  </p>
                )}
                <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                  Previous: {formatDuration(trendComparison.previousMs)}
                </p>
              </div>
            </div>

            <div className="h-44 w-full">
              <Line data={lineData} options={lineOptions} />
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              {trendSeries.datasets.map((ds, i) => (
                <span key={ds.id} className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: seriesColor(ds, i) }} />
                  {ds.label}
                  <span className="font-mono tabular-nums">{formatDuration(ds.totalMs)}</span>
                </span>
              ))}
              {trendSeries.dailyGoalHours !== null && (
                <span className="inline-flex items-center gap-2">
                  <span className="inline-block w-3 border-t border-dashed border-slate-500" />
                  Goal
                  <span className="font-mono tabular-nums">
                    {formatDuration(trendSeries.dailyGoalHours * MS_PER_HOUR)}/day
                  </span>
                </span>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
