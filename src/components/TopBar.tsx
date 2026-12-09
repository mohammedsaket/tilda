import React from 'react';
import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { STUDIES, useOversight } from '../context/OversightContext';
import { DateRangeOption } from '../types/oversight';

export function DesktopTopBar() {
  const {
    activeView,
    studyScope,
    dateRange,
    setDateRange,
    lastSyncedLabel,
    isSyncing,
    triggerSync,
    systemMode,
  } = useOversight();

  const selectedStudy = STUDIES.find((s) => s.id === studyScope);
  const overviewSubtitle = selectedStudy
    ? `${selectedStudy.id} · ${selectedStudy.phase} · ${selectedStudy.sitesCount} sites · Tuesday, 08 Dec 2026`
    : '4 live studies · 60 sites · 2 active AI Teammates · Tuesday, 08 Dec 2026';

  const title =
    activeView === 'overview' ? 'Overview' : activeView === 'teammates' ? 'Teammates' : 'Review Queue';
  const subtitle =
    activeView === 'overview'
      ? overviewSubtitle
      : activeView === 'teammates'
        ? 'Each AI teammate’s filings, acceptance, and what it handed back'
        : 'Human judgment for uncertain AI calls · Dec 2026';

  const ranges: DateRangeOption[] = ['7d', '30d', '90d'];

  return (
    <header className="hidden lg:flex bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-xl py-gutter-md flex-wrap items-center justify-between gap-gutter-md">
      <div>
        <h1 className="font-headline text-headline-sm text-light-on-surface">{title}</h1>
        <p className="text-label-sm text-light-on-surface-variant">{subtitle}</p>
      </div>

      <div className="flex items-center gap-gutter-md">
        <div className="flex items-center gap-gutter-sm text-light-on-surface-variant">
          {systemMode === 'sync_error' ? (
            <AlertCircle className="w-4 h-4 text-light-error" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-success" aria-hidden="true" />
          )}
          <span className="text-label-sm">
            {systemMode === 'sync_error' ? 'Sync failed · 14m stale' : lastSyncedLabel}
          </span>
          <button
            type="button"
            onClick={triggerSync}
            disabled={isSyncing}
            className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span className="text-label-sm">{isSyncing ? 'Syncing…' : 'Refresh'}</span>
          </button>
        </div>

        <div
          role="group"
          aria-label="Date range"
          className="inline-flex rounded border border-light-outline-variant bg-light-surface-container-low p-0.5"
        >
          {ranges.map((r) => {
            const active = dateRange === r;
            return (
              <button
                key={r}
                type="button"
                aria-pressed={active}
                onClick={() => setDateRange(r)}
                className={`px-gutter-sm py-1 rounded-sm text-label-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                  active
                    ? 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {r}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
