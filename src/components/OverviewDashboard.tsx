import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  CloudOff,
  Flag,
  Mail,
  PauseCircle,
  Play,
  PlayCircle,
  RefreshCw,
  Clock,
  Table2,
  LineChart,
} from 'lucide-react';
import {
  ACCEPTANCE_SERIES,
  ESCALATIONS_BY_REASON,
  STUDIES,
  TEAMMATES,
} from '../data/mockOversightData';
import { useOversight } from '../context/OversightContext';
import { SystemMode } from '../types/oversight';
import { DashboardSkeleton } from './ui/Skeleton';
import { EmptyState } from './ui/EmptyState';

export function OverviewDashboard() {
  const {
    studyScope,
    dateRange,
    pendingCount,
    scopedPendingItems,
    activityFeed,
    systemMode,
    setSystemMode,
    lastSyncedLabel,
    isSyncing,
    triggerSync,
    setActiveView,
    navigateToQueueWithFilter,
    setAuditModalOpen,
    resetDemoData,
    setSimulateNextSaveFailure,
  } = useOversight();

  const [accAsTable, setAccAsTable] = useState(false);
  const [escAsTable, setEscAsTable] = useState(false);
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);

  const selectedStudy = STUDIES.find((s) => s.id === studyScope);

  const due24Count = scopedPendingItems.filter(
    (item) => item.dueHoursRemaining !== undefined && item.dueHoursRemaining <= 24
  ).length;

  const studyScaleMultiplier = studyScope === 'ALL' ? 1 : 0.28;
  const totalStudiesCount = studyScope === 'ALL' ? 4 : 1;
  const activeSitesCount = selectedStudy ? selectedStudy.sitesCount : 60;
  const rangeDocsBase = dateRange === '7d' ? 136 : dateRange === '30d' ? 512 : 1460;
  const docsQcCount = Math.round(rangeDocsBase * studyScaleMultiplier);
  const autonomousRate = dateRange === '7d' ? '95.6%' : dateRange === '30d' ? '95.2%' : '94.4%';

  const acceptanceData = ACCEPTANCE_SERIES[dateRange];
  const escalationData = ESCALATIONS_BY_REASON[dateRange];

  const scopedActivity = activityFeed
    .filter((act) => studyScope === 'ALL' || act.studyId === studyScope)
    .slice(0, 8);

  const renderActivityIcon = (icon: 'task_alt' | 'mail' | 'flag' | 'schedule', tone: 'success' | 'info' | 'warning') => {
    const cls =
      tone === 'success'
        ? 'text-success'
        : tone === 'info'
        ? 'text-info'
        : 'text-warning';
    if (icon === 'task_alt') return <CheckCircle2 className={`w-[18px] h-[18px] ${cls} shrink-0`} aria-hidden="true" />;
    if (icon === 'mail') return <Mail className={`w-[18px] h-[18px] ${cls} shrink-0`} aria-hidden="true" />;
    if (icon === 'flag') return <Flag className={`w-[18px] h-[18px] ${cls} shrink-0`} aria-hidden="true" />;
    return <Clock className={`w-[18px] h-[18px] ${cls} shrink-0`} aria-hidden="true" />;
  };

  // Map data values (90%..98%) to SVG Y coordinates (125..30)
  const mapPctToY = (pct: number) => {
    const clamped = Math.max(90, Math.min(98, Number(pct)));
    return Math.round(125 - ((clamped - 90) / 8) * 95);
  };

  const xCoords = [45, 125, 205, 285, 365, 455];
  const tmfPolyline = acceptanceData.points
    .map((p, idx) => `${xCoords[idx]},${mapPctToY(p.tmf)}`)
    .join(' ');
  const sitesPolyline = acceptanceData.points
    .map((p, idx) => `${xCoords[idx]},${mapPctToY(Number(p.sites))}`)
    .join(' ');

  return (
    <div className="flex flex-col w-full min-w-0">
      {/* Mobile Top Header (Screen 6c) */}
      <header className="md:hidden bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-7 h-7 rounded bg-light-primary text-light-on-primary flex items-center justify-center">
            <ClipboardCheck className="w-[18px] h-[18px]" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-title-md text-light-on-surface">Overview</h1>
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
        {/* Screen 5: Sync Error Banner (if simulated) */}
        {systemMode === 'sync_error' && (
          <section aria-label="Sync error state" className="flex flex-col gap-gutter-sm">
            <div
              role="alert"
              className="bg-light-error-container text-light-on-error-container border border-light-error rounded-lg px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-sm">
                <CloudOff className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="text-body-md">
                  Couldn&apos;t sync with the eTMF. Showing data from 14 minutes ago.
                </span>
              </div>
              <button
                type="button"
                onClick={triggerSync}
                className="px-gutter-md py-gutter-sm min-h-[32px] rounded bg-light-error text-light-on-error text-label-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-error focus-visible:ring-offset-2"
              >
                Retry
              </button>
            </div>
            <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg px-gutter-lg py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-md">
              <span className="text-title-sm text-light-on-surface-variant tabular-nums">
                {pendingCount} items awaiting review (cached 07:28 UTC)
              </span>
              <span className="text-label-sm text-light-on-surface-variant">
                Read-only until sync recovers
              </span>
            </div>
          </section>
        )}

        {/* Screen 5: Loading Skeleton Mode */}
        {systemMode === 'loading' ? (
          <DashboardSkeleton />
        ) : (
          <div className={systemMode === 'sync_error' ? 'opacity-80 flex flex-col gap-gutter-lg' : 'flex flex-col gap-gutter-md lg:gap-gutter-lg'}>
            {/* Row 1: Needs Your Judgment Hero Strip (or All Caught Up Empty State) */}
            {pendingCount === 0 ? (
              <EmptyState
                variant="primary"
                icon={
                  <span className="w-10 h-10 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                  </span>
                }
                title="All caught up"
                description="No items await your judgment. Everything else was filed autonomously."
                actions={
                  <>
                    <button
                      type="button"
                      onClick={() => setAuditModalOpen(true)}
                      className="inline-flex items-center justify-center px-gutter-md py-gutter-sm min-h-[40px] rounded bg-light-surface-container-lowest text-label-md text-light-primary hover:bg-light-primary-tint shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-on-primary"
                    >
                      View Audit Log
                    </button>
                    <button
                      type="button"
                      onClick={resetDemoData}
                      className="inline-flex items-center justify-center px-gutter-md py-gutter-sm min-h-[40px] rounded bg-light-on-primary/15 border border-light-on-primary/25 text-label-md text-light-on-primary hover:bg-light-on-primary/25"
                    >
                      Restore sample queue
                    </button>
                  </>
                }
              />
            ) : (
              <section
                aria-labelledby="judgment-heading"
                className="bg-light-primary text-light-on-primary rounded-lg p-gutter-md md:p-gutter-lg lg:p-gutter-xl shadow-sm flex flex-wrap items-center justify-between gap-gutter-md lg:gap-gutter-lg"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full bg-warning-container text-on-warning-container">
                      <span className="w-1.5 h-1.5 rounded-full bg-warning" aria-hidden="true" />
                      <span className="text-label-sm">Needs your judgment</span>
                    </span>
                    <span className="text-label-sm text-light-on-primary-container tabular-nums">
                      Oldest item waiting 4d 6h
                    </span>
                  </div>
                  <div className="flex items-baseline gap-gutter-md mt-gutter-xs">
                    <h2
                      id="judgment-heading"
                      className="font-editorial text-headline-lg text-light-on-primary tabular-nums"
                    >
                      {pendingCount} {pendingCount === 1 ? 'item' : 'items'} awaiting review
                    </h2>
                  </div>
                  <p className="text-body-md text-light-on-primary-container">
                    {pendingCount} {pendingCount === 1 ? 'item' : 'items'} awaiting you, {due24Count} due within 24h{' '}
                    {studyScope === 'ALL' ? 'across ONC-301 and CARD-210' : `in ${studyScope}`}. Everything else was filed autonomously.
                  </p>
                </div>

                <div className="flex flex-col items-stretch md:items-end gap-gutter-sm shrink-0 w-full md:w-auto">
                  <button
                    type="button"
                    onClick={() => setActiveView('queue')}
                    className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] md:min-h-[40px] whitespace-nowrap rounded bg-light-surface-container-lowest text-light-primary hover:bg-light-primary-tint transition-colors duration-100 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-on-primary focus-visible:ring-offset-2 focus-visible:ring-offset-light-primary font-medium text-label-md"
                  >
                    <Play className="w-[18px] h-[18px] fill-current" aria-hidden="true" />
                    <span>Start reviewing</span>
                  </button>
                </div>
              </section>
            )}

            {/* Row 2: AI Teammates */}
            <section id="teammates" aria-labelledby="teammates-heading" className="flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <h2 id="teammates-heading" className="text-title-md text-light-on-surface">
                  AI Teammates
                </h2>
                <span className="text-label-sm text-light-on-surface-variant hidden md:inline">
                  Click a live teammate to open its filtered review queue
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-gutter-md items-stretch">
                {/* Teammate 1: TMF Teammate (or Degraded Paused State from Screen 5) */}
                {systemMode === 'degraded_teammate' ? (
                  <article className="h-full bg-light-surface-container-lowest border border-warning rounded-lg p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-md">
                    <div className="flex items-start justify-between gap-gutter-sm">
                      <div>
                        <h3 className="text-title-sm text-light-on-surface">TMF Teammate</h3>
                        <p className="text-label-sm text-light-on-surface-variant">
                          eTMF classification &amp; QC
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full bg-warning-container text-on-warning-container shrink-0">
                        <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="text-label-sm">Paused</span>
                      </span>
                    </div>
                    <p className="text-body-md text-on-warning-container bg-warning-container/60 p-gutter-sm rounded">
                      Paused: awaiting eTMF credentials. Service account token for Veeva Vault expired at 06:00 UTC. Re-authenticate to resume filing.
                    </p>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setSystemMode('normal')}
                        className="px-gutter-sm py-1.5 rounded bg-light-primary text-light-on-primary text-label-sm hover:bg-light-primary-container"
                      >
                        Re-authenticate token
                      </button>
                    </div>
                  </article>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigateToQueueWithFilter({ teammateTab: 'tmf' })}
                    className="text-left h-full bg-light-primary text-light-on-primary rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-md shadow-sm hover:bg-light-primary-container transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
                  >
                    <div className="flex items-start justify-between gap-gutter-sm w-full">
                      <div>
                        <h3 className="text-title-sm text-light-on-primary">
                          {TEAMMATES[0].name}
                        </h3>
                        <p className="text-label-sm text-light-on-primary-container">
                          {TEAMMATES[0].subtitle}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container shrink-0">
                        <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="text-label-sm">Running</span>
                      </span>
                    </div>

                    <div className="flex items-end justify-between gap-gutter-sm w-full">
                      <div>
                        <span className="text-label-sm text-light-on-primary-container block">
                          Acceptance rate ({dateRange})
                        </span>
                        <span className="text-headline-sm text-light-on-primary tabular-nums">
                          {TEAMMATES[0].acceptanceRate[dateRange]}%
                        </span>
                      </div>
                      <svg
                        width="84"
                        height="28"
                        viewBox="0 0 84 28"
                        aria-label="TMF Teammate acceptance trend"
                        className="shrink-0"
                      >
                        <polyline
                          fill="none"
                          stroke="#D5F6FF"
                          strokeWidth="2"
                          points="2,20 16,18 30,19 44,14 58,12 72,10 82,8"
                        />
                      </svg>
                    </div>

                    <div className="grid grid-cols-3 gap-gutter-sm pt-gutter-sm border-t border-light-on-primary/20 w-full">
                      <div>
                        <span className="text-label-sm text-light-on-primary-container block">
                          Completed
                        </span>
                        <span className="text-title-sm text-light-on-primary tabular-nums">
                          {Math.round(TEAMMATES[0].completed[dateRange] * studyScaleMultiplier)}
                        </span>
                      </div>
                      <div>
                        <span className="text-label-sm text-light-on-primary-container block">
                          In progress
                        </span>
                        <span className="text-title-sm text-light-on-primary tabular-nums">
                          {Math.max(2, Math.round(TEAMMATES[0].inProgress * studyScaleMultiplier))}
                        </span>
                      </div>
                      <div>
                        <span className="text-label-sm text-light-on-primary-container block">
                          Escalated
                        </span>
                        <span className="text-title-sm text-warning-container tabular-nums">
                          {scopedPendingItems.filter((i) => i.teammateId === 'tmf').length}
                        </span>
                      </div>
                    </div>
                  </button>
                )}

                {/* Teammate 2: Site & Study Management */}
                <button
                  type="button"
                  onClick={() => navigateToQueueWithFilter({ teammateTab: 'sites' })}
                  className="text-left h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-md hover:border-light-primary transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
                >
                  <div className="flex items-start justify-between gap-gutter-sm w-full">
                    <div>
                      <h3 className="text-title-sm text-light-on-surface">
                        {TEAMMATES[1].name}
                      </h3>
                      <p className="text-label-sm text-light-on-surface-variant">
                        {TEAMMATES[1].subtitle}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container shrink-0">
                      <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="text-label-sm">Running</span>
                    </span>
                  </div>

                  <div className="flex items-end justify-between gap-gutter-sm w-full">
                    <div>
                      <span className="text-label-sm text-light-on-surface-variant block">
                        Acceptance rate ({dateRange})
                      </span>
                      <span className="text-headline-sm text-light-on-surface tabular-nums">
                        {TEAMMATES[1].acceptanceRate[dateRange]}%
                      </span>
                    </div>
                    <svg
                      width="84"
                      height="28"
                      viewBox="0 0 84 28"
                      aria-label="Site and Study Management acceptance trend"
                      className="shrink-0"
                    >
                      <polyline
                        fill="none"
                        stroke="#1D4ED8"
                        strokeWidth="2"
                        points="2,22 16,21 30,17 44,18 58,15 72,13 82,11"
                      />
                    </svg>
                  </div>

                  <div className="grid grid-cols-3 gap-gutter-sm pt-gutter-sm border-t border-light-surface-variant w-full">
                    <div>
                      <span className="text-label-sm text-light-on-surface-variant block">
                        Completed
                      </span>
                      <span className="text-title-sm text-light-on-surface tabular-nums">
                        {Math.round(TEAMMATES[1].completed[dateRange] * studyScaleMultiplier)}
                      </span>
                    </div>
                    <div>
                      <span className="text-label-sm text-light-on-surface-variant block">
                        In progress
                      </span>
                      <span className="text-title-sm text-info tabular-nums">
                        {Math.max(1, Math.round(TEAMMATES[1].inProgress * studyScaleMultiplier))}
                      </span>
                    </div>
                    <div>
                      <span className="text-label-sm text-light-on-surface-variant block">
                        Escalated
                      </span>
                      <span className="text-title-sm text-warning tabular-nums">
                        {scopedPendingItems.filter((i) => i.teammateId === 'sites').length}
                      </span>
                    </div>
                  </div>
                </button>

                {/* Teammates 3 & 4 (Coming soon) */}
                {TEAMMATES.slice(2).map((tm) => (
                  <div
                    key={tm.id}
                    aria-disabled="true"
                    className="h-full bg-light-surface-container-low border border-light-surface-variant rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-md cursor-not-allowed"
                  >
                    <div className="flex items-start justify-between gap-gutter-sm">
                      <div>
                        <h3 className="text-title-sm text-light-on-surface-variant">{tm.name}</h3>
                        <p className="text-label-sm text-light-on-surface-variant">{tm.subtitle}</p>
                      </div>
                      <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-neutral-container text-on-neutral-container shrink-0">
                        <span className="text-label-sm">Coming soon</span>
                      </span>
                    </div>
                    <p className="text-body-md text-light-on-surface-variant">{tm.description}</p>
                    <div className="pt-gutter-sm border-t border-light-outline-variant/50">
                      <span className="text-label-sm text-light-on-surface-variant">
                        {tm.scheduledLabel}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Row 2b: Portfolio Scale Strip (Desktop & Tablet) */}
            <section
              aria-label="Portfolio scale metrics"
              className="hidden md:flex bg-light-primary text-light-on-primary rounded-lg p-gutter-lg lg:p-gutter-xl shadow-sm flex-col gap-gutter-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <h2 className="font-editorial text-headline-lg text-light-on-primary">
                  AI Teammates executing across…
                </h2>
                <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-full bg-light-on-primary/15 border border-light-on-primary/20 text-light-on-primary-container">
                  <span className="text-label-sm">At scale · {dateRange} window</span>
                </span>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
                <article className="h-full bg-light-primary-container border border-light-on-primary/20 rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md">
                  <p className="font-editorial text-headline-lg text-light-on-primary tabular-nums">
                    {totalStudiesCount}
                  </p>
                  <div>
                    <p className="text-title-sm text-light-on-primary">
                      {totalStudiesCount === 1 ? 'Live study' : 'Live studies'}
                    </p>
                    <p className="text-label-sm text-light-on-primary-container">
                      {selectedStudy ? selectedStudy.phase : 'ONC-301, CARD-210, +2'}
                    </p>
                  </div>
                </article>
                <article className="h-full bg-light-on-primary/10 border border-light-on-primary/15 rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md">
                  <p className="font-editorial text-headline-lg text-light-on-primary tabular-nums">
                    {activeSitesCount}
                  </p>
                  <div>
                    <p className="text-title-sm text-light-on-primary">Active sites</p>
                    <p className="text-label-sm text-light-on-primary-container">
                      {selectedStudy ? selectedStudy.region : 'North America & EU'}
                    </p>
                  </div>
                </article>
                <article className="h-full bg-light-on-primary/10 border border-light-on-primary/15 rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md">
                  <p className="font-editorial text-headline-lg text-light-on-primary tabular-nums">
                    {docsQcCount}
                  </p>
                  <div>
                    <p className="text-title-sm text-light-on-primary">Documents QC&apos;d</p>
                    <p className="text-label-sm text-light-on-primary-container">
                      Last {dateRange === '7d' ? '7 days' : dateRange === '30d' ? '30 days' : '90 days'}
                    </p>
                  </div>
                </article>
                <article className="h-full bg-light-on-primary/10 border border-light-on-primary/15 rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md">
                  <p className="font-editorial text-headline-lg text-light-on-primary tabular-nums">
                    {autonomousRate}
                  </p>
                  <div>
                    <p className="text-title-sm text-light-on-primary">Autonomous rate</p>
                    <p className="text-label-sm text-light-on-primary-container">
                      +1.1 pts vs prior {dateRange}
                    </p>
                  </div>
                </article>
              </div>
            </section>

            {/* Row 3: Two Chart Cards Side by Side */}
            <section
              aria-label="Performance and escalation analytics"
              className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-stretch"
            >
              {/* Chart A: Acceptance Rate Over Time */}
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md md:p-gutter-lg flex flex-col justify-between gap-gutter-md">
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div>
                    <h2 className="text-title-md text-light-on-surface">
                      Acceptance rate over time
                    </h2>
                    <p className="text-label-sm text-light-on-surface-variant">
                      94% target threshold · Last {dateRange === '7d' ? '7 days' : dateRange === '30d' ? '30 days' : '90 days'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAccAsTable((v) => !v)}
                    className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded border border-light-outline-variant text-label-sm text-light-primary hover:bg-light-primary-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary whitespace-nowrap shrink-0"
                  >
                    {accAsTable ? (
                      <LineChart className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Table2 className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>{accAsTable ? 'View as chart' : 'View as table'}</span>
                  </button>
                </div>

                {!accAsTable ? (
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="relative">
                      <svg
                        viewBox="0 0 480 160"
                        className="w-full h-[160px]"
                        role="img"
                        aria-label="Line chart showing TMF Teammate and Site Management acceptance against 94% target"
                      >
                        <line x1="36" y1="30" x2="465" y2="30" stroke="#DBE4E7" strokeWidth="1" />
                        <line
                          x1="36"
                          y1="77"
                          x2="465"
                          y2="77"
                          stroke="#92400E"
                          strokeWidth="1.5"
                          strokeDasharray="4 4"
                        />
                        <line x1="36" y1="125" x2="465" y2="125" stroke="#DBE4E7" strokeWidth="1" />
                        <text x="4" y="34" fontSize="11" fill="#3F484B">
                          98%
                        </text>
                        <text x="4" y="81" fontSize="11" fill="#92400E" fontWeight="600">
                          94%
                        </text>
                        <text x="4" y="129" fontSize="11" fill="#3F484B">
                          90%
                        </text>
                        <polyline
                          fill="none"
                          stroke="#0D5C63"
                          strokeWidth="2.5"
                          points={tmfPolyline}
                        />
                        <polyline
                          fill="none"
                          stroke="#1D4ED8"
                          strokeWidth="2.5"
                          points={sitesPolyline}
                        />
                        {acceptanceData.points.map((pt, idx) => (
                          <g
                            key={pt.label}
                            onMouseEnter={() => setHoveredPointIdx(idx)}
                            onMouseLeave={() => setHoveredPointIdx(null)}
                            className="cursor-pointer"
                          >
                            <circle
                              cx={xCoords[idx]}
                              cy={mapPctToY(pt.tmf)}
                              r={hoveredPointIdx === idx ? 5 : 3}
                              fill="#0D5C63"
                            />
                            <circle
                              cx={xCoords[idx]}
                              cy={mapPctToY(Number(pt.sites))}
                              r={hoveredPointIdx === idx ? 5 : 3}
                              fill="#1D4ED8"
                            />
                            <rect
                              x={xCoords[idx] - 25}
                              y={16}
                              width="50"
                              height="120"
                              fill="transparent"
                            />
                          </g>
                        ))}
                        <text x="36" y="148" fontSize="11" fill="#3F484B">
                          {acceptanceData.points[0].label}
                        </text>
                        <text x="190" y="148" fontSize="11" fill="#3F484B">
                          {acceptanceData.points[2].label}
                        </text>
                        <text x="345" y="148" fontSize="11" fill="#3F484B">
                          {acceptanceData.points[4].label}
                        </text>
                        <text x="425" y="148" fontSize="11" fill="#3F484B">
                          {acceptanceData.points[5].label}
                        </text>
                      </svg>
                      {hoveredPointIdx !== null && (
                        <div className="absolute top-1 right-2 bg-light-inverse-surface text-light-inverse-on-surface px-2 py-1 rounded text-label-sm tabular-nums shadow-sm pointer-events-none">
                          {acceptanceData.points[hoveredPointIdx].label}: TMF{' '}
                          {acceptanceData.points[hoveredPointIdx].tmf}% · Sites{' '}
                          {acceptanceData.points[hoveredPointIdx].sites}%
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-gutter-md text-label-sm text-light-on-surface-variant">
                      <span className="inline-flex items-center gap-gutter-xs">
                        <span className="w-3 h-0.5 bg-light-primary inline-block" />
                        TMF Teammate ({TEAMMATES[0].acceptanceRate[dateRange]}%)
                      </span>
                      <span className="inline-flex items-center gap-gutter-xs">
                        <span className="w-3 h-0.5 bg-info inline-block" />
                        Site &amp; Study Mgmt ({TEAMMATES[1].acceptanceRate[dateRange]}%)
                      </span>
                      <span className="inline-flex items-center gap-gutter-xs">
                        <span className="w-3 h-0.5 border-t border-dashed border-warning inline-block" />
                        94% target
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                        <tr>
                          <th scope="col" className="px-gutter-sm py-gutter-xs text-label-sm text-light-on-surface-variant">
                            Period
                          </th>
                          <th scope="col" className="px-gutter-sm py-gutter-xs text-label-sm text-light-on-surface-variant text-right">
                            TMF Teammate
                          </th>
                          <th scope="col" className="px-gutter-sm py-gutter-xs text-label-sm text-light-on-surface-variant text-right">
                            Site &amp; Study Mgmt
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-surface-variant tabular-nums text-body-md">
                        {acceptanceData.tableRows.map((row) => (
                          <tr key={row.period}>
                            <td className="px-gutter-sm py-gutter-xs">{row.period}</td>
                            <td className={`px-gutter-sm py-gutter-xs text-right ${row.highlight ? 'text-success font-medium' : ''}`}>
                              {row.tmf}
                            </td>
                            <td className={`px-gutter-sm py-gutter-xs text-right ${row.highlight ? 'text-success font-medium' : ''}`}>
                              {row.sites}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <p className="text-body-md text-light-on-surface-variant bg-light-surface-container-low rounded px-gutter-sm py-gutter-xs">
                  Summary: {acceptanceData.summary}
                </p>
              </article>

              {/* Chart B: Escalations by Reason */}
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md md:p-gutter-lg flex flex-col justify-between gap-gutter-md">
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div>
                    <h2 className="text-title-md text-light-on-surface">Escalations by reason</h2>
                    <p className="text-label-sm text-light-on-surface-variant">
                      {escalationData.totalLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEscAsTable((v) => !v)}
                    className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded border border-light-outline-variant text-label-sm text-light-primary hover:bg-light-primary-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary whitespace-nowrap shrink-0"
                  >
                    {escAsTable ? (
                      <LineChart className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Table2 className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>{escAsTable ? 'View as chart' : 'View as table'}</span>
                  </button>
                </div>

                {!escAsTable ? (
                  <div className="flex flex-col gap-gutter-sm">
                    {escalationData.rows.map((row) => (
                      <button
                        key={row.key}
                        type="button"
                        onClick={() => navigateToQueueWithFilter({ reason: row.key })}
                        title={`Filter Review Queue by ${row.label}`}
                        className="text-left flex flex-col gap-gutter-xs group rounded p-1 -m-1 hover:bg-light-surface-container-low transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                      >
                        <div className="flex justify-between text-label-sm w-full">
                          <span className="text-light-on-surface group-hover:text-light-primary transition-colors">
                            {row.label}
                          </span>
                          <span className="tabular-nums text-light-on-surface-variant">
                            {row.count} ({row.pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-light-surface-container rounded-full overflow-hidden">
                          <div
                            className={`h-full ${row.barColorClass} rounded-full`}
                            style={{ width: `${row.pct}%` }}
                          />
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                        <tr>
                          <th scope="col" className="px-gutter-sm py-gutter-xs text-label-sm text-light-on-surface-variant">
                            Reason
                          </th>
                          <th scope="col" className="px-gutter-sm py-gutter-xs text-label-sm text-light-on-surface-variant text-right">
                            Count
                          </th>
                          <th scope="col" className="px-gutter-sm py-gutter-xs text-label-sm text-light-on-surface-variant text-right">
                            Share
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-surface-variant tabular-nums text-body-md">
                        {escalationData.rows.map((row) => (
                          <tr
                            key={row.key}
                            onClick={() => navigateToQueueWithFilter({ reason: row.key })}
                            className="cursor-pointer hover:bg-light-surface-container-low"
                          >
                            <td className="px-gutter-sm py-gutter-xs">{row.shortLabel}</td>
                            <td className="px-gutter-sm py-gutter-xs text-right">{row.count}</td>
                            <td className="px-gutter-sm py-gutter-xs text-right">{row.pct}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <p className="text-body-md text-light-on-surface-variant bg-light-surface-container-low rounded px-gutter-sm py-gutter-xs">
                  Summary: {escalationData.summary}
                </p>
              </article>
            </section>

            {/* Row 4: Recent AI Activity Feed */}
            <section
              aria-labelledby="activity-heading"
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-md"
            >
              <div className="flex items-center justify-between">
                <h2 id="activity-heading" className="text-title-md text-light-on-surface">
                  Recent AI activity
                </h2>
                <span className="text-label-sm text-light-on-surface-variant">
                  Last {scopedActivity.length} autonomous actions
                </span>
              </div>

              <ul className="divide-y divide-light-surface-variant">
                {scopedActivity.map((act) => (
                  <li
                    key={act.id}
                    className="py-gutter-sm flex items-center justify-between gap-gutter-md"
                  >
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      {renderActivityIcon(act.icon, act.tone)}
                      <span className="text-body-md text-light-on-surface">
                        {act.highlightMono && act.message.includes(act.highlightMono) ? (
                          <>
                            {act.message.split(act.highlightMono)[0]}
                            <span className="font-mono text-mono-sm">{act.highlightMono}</span>
                            {act.message.split(act.highlightMono)[1]}
                          </>
                        ) : (
                          act.message
                        )}
                      </span>
                    </div>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant shrink-0 tabular-nums">
                      {act.timestampUtc}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {/* Footer Demo Disclaimer + Interactive System State Simulator */}
        <footer className="pt-gutter-sm pb-gutter-md flex flex-wrap items-center justify-between gap-gutter-md text-label-sm text-light-on-surface-variant border-t border-light-outline-variant/60">
          <span>Demo data. Not real study information.</span>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <label className="inline-flex items-center gap-gutter-xs">
              <span>Preview state:</span>
              <select
                aria-label="Preview system state"
                value={systemMode}
                onChange={(e) => setSystemMode(e.target.value as SystemMode)}
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-2 py-1 text-label-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
              >
                <option value="normal">Live sync (Normal)</option>
                <option value="sync_error">Sync error (Stale read-only)</option>
                <option value="degraded_teammate">Degraded teammate (Paused)</option>
                <option value="queue_error">Full-pane Queue error</option>
                <option value="loading">Loading skeletons</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => {
                setSimulateNextSaveFailure(true);
                setActiveView('queue');
              }}
              className="px-2 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low"
            >
              Test failed save
            </button>
            <button
              type="button"
              onClick={resetDemoData}
              className="px-2 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-primary-tint"
            >
              Reset demo
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
