import { useState } from 'react';
import { EntryForm } from '../components/EntryForm';
import { CloseIcon, PlusIcon, SearchIcon } from '../components/icons';
import { useNow } from '../hooks/useNow';
import { findCategory } from '../lib/categories';
import { EMPTY_FILTER, filterEntries, findJumpTarget, isFilterActive } from '../lib/historyFilter';
import {
  crossesMidnight,
  formatDayLabel,
  formatDuration,
  formatTimeRange,
  groupEntriesByStartDay,
} from '../lib/time';
import { useAppStore } from '../store/useAppStore';
import type { Entry } from '../types';

export function HistoryPage() {
  const now = useNow();
  const entries = useAppStore((s) => s.entries);
  const categories = useAppStore((s) => s.categories);
  const [formOpen, setFormOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<Entry | null>(null);

  const [filter, setFilter] = useState(EMPTY_FILTER);
  const [jumpDate, setJumpDate] = useState('');

  const filtering = isFilterActive(filter);
  const visibleEntries = filterEntries(entries, categories, filter);
  const dayGroups = groupEntriesByStartDay(visibleEntries);

  // Categories that actually appear in history, so chips never lead to an empty list.
  const usedIds = new Set(entries.map((e) => e.categoryId));
  const filterCategories = categories.filter((c) => usedIds.has(c.id));

  const jumpTo = (value: string) => {
    setJumpDate(value);
    const target = findJumpTarget(dayGroups, value);
    if (!target) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document
      .getElementById(`history-day-${target.dayStart}`)
      ?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  };

  const clearFilters = () => {
    setFilter(EMPTY_FILTER);
    setJumpDate('');
  };

  const openAdd = () => {
    setSelectedEntry(null);
    setFormOpen(true);
  };

  const openEdit = (e: Entry) => {
    setSelectedEntry(e);
    setFormOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pt-2">
        <h1 className="text-2xl font-medium">History</h1>
        <button
          id="entry-add"
          type="button"
          className="btn-primary min-h-10 px-4"
          onClick={openAdd}
        >
          <PlusIcon className="h-4 w-4" />
          Add entry
        </button>
      </div>

      {entries.length > 0 && (
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="history-search"
                type="search"
                aria-label="Search notes and categories"
                placeholder="Search"
                value={filter.query}
                onChange={(e) => setFilter({ ...filter, query: e.target.value })}
                className="input min-h-10 pr-3 pl-9 text-sm [&::-webkit-search-cancel-button]:hidden"
              />
            </div>
            <input
              id="history-jump"
              type="date"
              aria-label="Jump to date"
              value={jumpDate}
              onChange={(e) => jumpTo(e.target.value)}
              className="input min-h-10 w-40 shrink-0 text-sm"
            />
          </div>

          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filter by category">
            <button
              id="history-filter-all"
              type="button"
              aria-pressed={filter.categoryId === null}
              className={`${filter.categoryId === null ? 'chip-on' : 'chip-off'} shrink-0`}
              onClick={() => setFilter({ ...filter, categoryId: null })}
            >
              All
            </button>
            {filterCategories.map((c) => (
              <button
                key={c.id}
                id={`history-filter-${c.id}`}
                type="button"
                aria-pressed={filter.categoryId === c.id}
                className={`${filter.categoryId === c.id ? 'chip-on' : 'chip-off'} shrink-0 gap-2`}
                onClick={() => setFilter({ ...filter, categoryId: filter.categoryId === c.id ? null : c.id })}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
                {c.name}
              </button>
            ))}
          </div>

          {filtering && (
            <div className="flex items-center justify-between px-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums">
                {visibleEntries.length} of {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
              </span>
              <button
                id="history-clear-filters"
                type="button"
                className="inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-slate-700 transition-colors duration-150 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                onClick={clearFilters}
              >
                <CloseIcon className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          )}
        </div>
      )}

      {dayGroups.length === 0 && filtering ? (
        <div className="card p-8 text-center">
          <p className="font-medium">No matching entries</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Try another word or category.</p>
        </div>
      ) : dayGroups.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="font-medium">No entries yet</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Completed timer sessions and manual entries will appear here.
          </p>
          <button
            id="history-empty-add"
            type="button"
            className="btn-primary mt-4"
            onClick={openAdd}
          >
            Add first entry
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {dayGroups.map((group) => {
            const dayLabel = formatDayLabel(group.dayStart, now);
            const totalLabel = formatDuration(group.totalMs);

            return (
              <section
                key={group.dayStart}
                id={`history-day-${group.dayStart}`}
                aria-label={`Entries for ${dayLabel}`}
                className="scroll-mt-4 space-y-2"
              >
                <div className="flex items-baseline justify-between px-1">
                  <h2 className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    {dayLabel}
                  </h2>
                  <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                    {totalLabel}
                  </span>
                </div>

                <ul className="card divide-y divide-slate-200/70 overflow-hidden dark:divide-white/10">
                  {group.entries.map((e) => {
                    const cat = findCategory(categories, e.categoryId);
                    const rangeLabel = formatTimeRange(e.start, e.end);
                    const durationLabel = formatDuration(e.end - e.start);
                    const spansNextDay = crossesMidnight(e.start, e.end);

                    return (
                      <li key={e.id}>
                        <button
                          id={`entry-item-${e.id}`}
                          type="button"
                          className="flex w-full items-center gap-3 p-3.5 text-left transition hover:bg-slate-50/70 dark:hover:bg-white/5"
                          onClick={() => openEdit(e)}
                        >
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-full"
                            style={{ backgroundColor: cat?.color ?? '#64748b' }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate font-medium">
                                {cat?.name ?? 'Unknown'}
                              </p>
                              {spansNextDay && (
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  continues next day
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {rangeLabel}
                            </p>
                            {e.note && (
                              <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-300">
                                {e.note}
                              </p>
                            )}
                          </div>
                          <span className="shrink-0 text-sm font-medium text-slate-600 dark:text-slate-300">
                            {durationLabel}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {formOpen && (
        <EntryForm
          entry={selectedEntry}
          now={now}
          onClose={() => setFormOpen(false)}
        />
      )}
    </div>
  );
}
