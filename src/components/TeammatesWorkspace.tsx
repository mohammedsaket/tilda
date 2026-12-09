import React from 'react';
import { ClipboardCheck, PauseCircle, PlayCircle, RefreshCw } from 'lucide-react';
import { TEAMMATES } from '../data/mockOversightData';
import { useOversight } from '../context/OversightContext';
import { EscalationReasonKey, TeammateId, TeammateSummary } from '../types/oversight';
import { ConfidenceBadge } from './ui/Badge';

const REASON_LABELS: Record<EscalationReasonKey, string> = {
  low_confidence: 'Low confidence',
  stalled_correction: 'Stalled correction',
  credential_expiring: 'Credential expiring',
  conflicting_versions: 'Version conflict',
};

function sparkline(values: number[], width = 140, height = 40): string {
  if (values.length < 2) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * (width - 4) + 2;
      const y = height - 4 - ((value - min) / span) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export function TeammatesWorkspace() {
  const {
    studyScope,
    dateRange,
    items,
    activityFeed,
    systemMode,
    setSystemMode,
    lastSyncedLabel,
    isSyncing,
    triggerSync,
    navigateToQueueWithFilter,
    setSelectedItemId,
  } = useOversight();

  const studyScale = studyScope === 'ALL' ? 1 : 0.28;
  const scopedItems = studyScope === 'ALL' ? items : items.filter((item) => item.studyId === studyScope);
  const liveTeammates = TEAMMATES.filter((teammate) => teammate.live && teammate.teammateKey);
  const scheduledTeammates = TEAMMATES.filter((teammate) => !teammate.live);

  const openQueue = (teammateId: TeammateId, itemId?: string) => {
    navigateToQueueWithFilter({ teammateTab: teammateId });
    if (itemId) setSelectedItemId(itemId);
  };

  return (
    <div className="flex flex-col w-full min-w-0">
      <header className="md:hidden bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-7 h-7 rounded bg-light-primary text-light-on-primary flex items-center justify-center">
            <ClipboardCheck className="w-[18px] h-[18px]" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-title-md text-light-on-surface">Teammates</h1>
            <p className="text-label-sm text-light-on-surface-variant">
              {studyScope === 'ALL' ? 'All studies' : studyScope} · {lastSyncedLabel.replace('Last synced ', 'Synced ')}
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Refresh sync"
          onClick={triggerSync}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded border border-light-outline-variant text-light-on-surface"
        >
          <RefreshCw className={`w-5 h-5 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
        </button>
      </header>

      <main className="w-full min-w-0 p-gutter-md md:p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-md lg:gap-gutter-lg pb-[80px] md:pb-gutter-xl">
        {systemMode === 'sync_error' && (
          <div
            role="alert"
            className="bg-light-error-container text-light-on-error-container border border-light-error rounded-lg px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
          >
            <span className="text-body-md">
              Couldn&apos;t sync with the eTMF. Teammate counts are from 14 minutes ago.
            </span>
            <button
              type="button"
              onClick={triggerSync}
              className="px-gutter-md py-gutter-sm min-h-[32px] rounded bg-light-error text-light-on-error text-label-sm"
            >
              Retry
            </button>
          </div>
        )}

        <p className="text-body-md text-light-on-surface-variant max-w-3xl">
          Overview is the work waiting on you. This page is each teammate: what it filed in the{' '}
          {dateRange === '7d' ? 'last 7 days' : dateRange === '30d' ? 'last 30 days' : 'last 90 days'}, and the
          documents it could not finish
          {studyScope === 'ALL' ? ' across all studies' : ` in ${studyScope}`}.
        </p>

        {systemMode === 'loading' ? (
          <div aria-label="Loading teammates" aria-busy="true" className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-md">
            {[0, 1].map((key) => (
              <div
                key={key}
                className="h-64 rounded-lg bg-light-surface-container-low border border-light-outline-variant animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-md items-stretch">
            {liveTeammates.map((teammate) => (
              <TeammatePanel
                key={teammate.id}
                teammate={teammate}
                paused={systemMode === 'degraded_teammate' && teammate.teammateKey === 'tmf'}
                dateRangeLabel={dateRange}
                completed={Math.round(teammate.completed[dateRange] * studyScale)}
                pendingItems={scopedItems.filter(
                  (item) => item.status === 'pending' && item.teammateId === teammate.teammateKey
                )}
                activity={activityFeed
                  .filter(
                    (entry) =>
                      entry.teammateId === teammate.teammateKey &&
                      (studyScope === 'ALL' || entry.studyId === studyScope)
                  )
                  .slice(0, 3)}
                onReauthenticate={() => setSystemMode('normal')}
                onOpenQueue={(itemId) => openQueue(teammate.teammateKey as TeammateId, itemId)}
              />
            ))}
          </div>
        )}

        <section aria-labelledby="scheduled-teammates-heading" className="flex flex-col gap-gutter-sm">
          <h2 id="scheduled-teammates-heading" className="text-title-md text-light-on-surface">
            Not filing yet
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {scheduledTeammates.map((teammate) => (
              <article
                key={teammate.id}
                className="bg-light-surface-container-low border border-light-surface-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm"
              >
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div>
                    <h3 className="text-title-sm text-light-on-surface-variant">{teammate.name}</h3>
                    <p className="text-label-sm text-light-on-surface-variant">{teammate.subtitle}</p>
                  </div>
                  <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-neutral-container text-on-neutral-container shrink-0">
                    <span className="text-label-sm">Scheduled</span>
                  </span>
                </div>
                <p className="text-body-md text-light-on-surface-variant">{teammate.description}</p>
                <p className="text-label-sm text-light-on-surface-variant">{teammate.scheduledLabel}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function TeammatePanel({
  teammate,
  paused,
  dateRangeLabel,
  completed,
  pendingItems,
  activity,
  onReauthenticate,
  onOpenQueue,
}: {
  teammate: TeammateSummary;
  paused: boolean;
  dateRangeLabel: string;
  completed: number;
  pendingItems: ReturnType<typeof useOversight>['items'];
  activity: ReturnType<typeof useOversight>['activityFeed'];
  onReauthenticate: () => void;
  onOpenQueue: (itemId?: string) => void;
}) {
  const line = sparkline(teammate.trendPoints);
  const shown = pendingItems.slice(0, 4);

  return (
    <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex items-start justify-between gap-gutter-sm">
        <div>
          <h2 className="text-title-md text-light-on-surface">{teammate.name}</h2>
          <p className="text-label-sm text-light-on-surface-variant">{teammate.subtitle}</p>
        </div>
        {paused ? (
          <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full bg-warning-container text-on-warning-container shrink-0">
            <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-label-sm">Paused</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container shrink-0">
            <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-label-sm">Running</span>
          </span>
        )}
      </div>

      {paused && (
        <div className="bg-warning-container/70 text-on-warning-container rounded p-gutter-sm flex flex-col gap-gutter-sm">
          <p className="text-body-md">
            Paused: the Veeva Vault service account token expired at 06:00 UTC. Documents already in the queue stay with you.
          </p>
          <div>
            <button
              type="button"
              onClick={onReauthenticate}
              className="px-gutter-sm py-1.5 rounded bg-light-primary text-light-on-primary text-label-sm hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              Re-authenticate token
            </button>
          </div>
        </div>
      )}

      <div className="flex items-end justify-between gap-gutter-md">
        <div className="grid grid-cols-3 gap-gutter-md flex-1">
          <div>
            <span className="text-label-sm text-light-on-surface-variant block">Acceptance ({dateRangeLabel})</span>
            <span className="text-headline-sm text-light-on-surface tabular-nums">
              {teammate.acceptanceRate[dateRangeLabel as '7d' | '30d' | '90d']}%
            </span>
          </div>
          <div>
            <span className="text-label-sm text-light-on-surface-variant block">Filed</span>
            <span className="text-headline-sm text-light-on-surface tabular-nums">{completed}</span>
          </div>
          <div>
            <span className="text-label-sm text-light-on-surface-variant block">Waiting on you</span>
            <span className="text-headline-sm text-warning tabular-nums">{pendingItems.length}</span>
          </div>
        </div>
        {line && (
          <svg
            width="140"
            height="40"
            viewBox="0 0 140 40"
            aria-label={`${teammate.name} acceptance trend`}
            className="shrink-0"
          >
            <polyline fill="none" stroke="#0D5C63" strokeWidth="2" points={line} />
          </svg>
        )}
      </div>

      <div className="flex flex-col gap-gutter-sm">
        <h3 className="text-title-sm text-light-on-surface">Handed back</h3>
        {shown.length === 0 ? (
          <p className="text-body-md text-light-on-surface-variant">
            Nothing from {teammate.name} is waiting in this study scope.
          </p>
        ) : (
          <ul className="flex flex-col border border-light-outline-variant rounded-lg divide-y divide-light-outline-variant overflow-hidden">
            {shown.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onOpenQueue(item.id)}
                  className="w-full text-left px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-light-primary"
                >
                  <span className="min-w-0">
                    <span className="text-label-md text-light-on-surface block">{item.title}</span>
                    <span className="text-label-sm text-light-on-surface-variant block">
                      {item.studyId} · {REASON_LABELS[item.escalationReason]}
                    </span>
                  </span>
                  <ConfidenceBadge score={item.confidenceScore} tier={item.confidenceTier} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {pendingItems.length > shown.length && (
          <p className="text-label-sm text-light-on-surface-variant tabular-nums">
            {pendingItems.length - shown.length} more in the queue
          </p>
        )}
      </div>

      {activity.length > 0 && (
        <div className="flex flex-col gap-gutter-xs">
          <h3 className="text-title-sm text-light-on-surface">Latest autonomous actions</h3>
          <ul className="flex flex-col gap-gutter-xs">
            {activity.map((entry) => (
              <li key={entry.id} className="text-body-md text-light-on-surface-variant flex justify-between gap-gutter-md">
                <span className="min-w-0">{entry.message}</span>
                <span className="font-mono text-mono-sm shrink-0 tabular-nums">{entry.timestampUtc}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-auto pt-gutter-sm">
        <button
          type="button"
          onClick={() => onOpenQueue()}
          className="inline-flex items-center justify-center px-gutter-md py-gutter-sm min-h-[40px] rounded bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
        >
          Review {teammate.name} queue
        </button>
      </div>
    </article>
  );
}
