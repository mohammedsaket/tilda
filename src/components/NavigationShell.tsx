import React from 'react';
import {
  Bot,
  ClipboardCheck,
  History,
  Inbox,
  LayoutDashboard,
  RefreshCw,
} from 'lucide-react';
import { STUDIES, useOversight } from '../context/OversightContext';
import { StudyId } from '../types/oversight';

export function DesktopSidebar() {
  const {
    activeView,
    setActiveView,
    studyScope,
    setStudyScope,
    pendingCount,
    setAuditModalOpen,
  } = useOversight();

  return (
    <aside
      aria-label="Primary navigation"
      className="hidden lg:flex w-[240px] shrink-0 min-h-screen bg-light-surface-container-lowest border-r border-light-outline-variant flex-col justify-between sticky top-0 h-screen"
    >
      <div>
        {/* Brand & Study Switcher */}
        <div className="px-gutter-lg py-gutter-lg border-b border-light-surface-variant flex flex-col gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-8 h-8 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-[18px] h-[18px]" aria-hidden="true" />
            </div>
            <div>
              <span className="text-title-sm text-light-on-surface block">Oversight Console</span>
              <span className="text-label-sm text-light-on-surface-variant block">
                ClinOps Supervision
              </span>
            </div>
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="text-label-sm text-light-on-surface-variant">Study scope</span>
            <select
              aria-label="Study scope"
              value={studyScope}
              onChange={(e) => setStudyScope(e.target.value as StudyId)}
              className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-sm py-2 text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            >
              <option value="ALL">All studies (4 live)</option>
              {STUDIES.map((study) => (
                <option key={study.id} value={study.id}>
                  {study.id} · {study.phase}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Nav Links */}
        <nav className="p-gutter-md flex flex-col gap-gutter-xs">
          <button
            type="button"
            onClick={() => setActiveView('overview')}
            aria-current={activeView === 'overview' ? 'page' : undefined}
            className={`w-full flex items-center justify-between px-gutter-sm py-gutter-sm rounded transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
              activeView === 'overview'
                ? 'bg-light-primary-tint text-light-on-primary-tint'
                : 'text-light-on-surface hover:bg-light-surface-container-low'
            }`}
          >
            <span className="flex items-center gap-gutter-sm">
              <LayoutDashboard
                className={`w-[18px] h-[18px] ${
                  activeView === 'overview' ? 'text-light-on-primary-tint' : 'text-light-on-surface-variant'
                }`}
                aria-hidden="true"
              />
              <span className={`text-label-md whitespace-nowrap ${activeView === 'overview' ? 'font-semibold' : ''}`}>
                Overview
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('queue')}
            aria-current={activeView === 'queue' ? 'page' : undefined}
            className={`w-full flex items-center justify-between px-gutter-sm py-gutter-sm rounded transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
              activeView === 'queue'
                ? 'bg-light-primary-tint text-light-on-primary-tint'
                : 'text-light-on-surface hover:bg-light-surface-container-low'
            }`}
          >
            <span className="flex items-center gap-gutter-sm">
              <Inbox
                className={`w-[18px] h-[18px] ${
                  activeView === 'queue' ? 'text-light-on-primary-tint' : 'text-light-on-surface-variant'
                }`}
                aria-hidden="true"
              />
              <span className={`text-label-md whitespace-nowrap ${activeView === 'queue' ? 'font-semibold' : ''}`}>
                Review Queue
              </span>
            </span>
            <span className="inline-flex items-center justify-center px-gutter-sm py-0.5 min-w-[24px] rounded-full bg-light-secondary-container text-light-on-secondary-container border border-light-outline-variant tabular-nums">
              <span className="text-label-sm">{pendingCount}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('teammates')}
            aria-current={activeView === 'teammates' ? 'page' : undefined}
            className={`w-full flex items-center justify-between px-gutter-sm py-gutter-sm rounded transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
              activeView === 'teammates'
                ? 'bg-light-primary-tint text-light-on-primary-tint'
                : 'text-light-on-surface hover:bg-light-surface-container-low'
            }`}
          >
            <span className="flex items-center gap-gutter-sm">
              <Bot
                className={`w-[18px] h-[18px] ${
                  activeView === 'teammates' ? 'text-light-on-primary-tint' : 'text-light-on-surface-variant'
                }`}
                aria-hidden="true"
              />
              <span className={`text-label-md whitespace-nowrap ${activeView === 'teammates' ? 'font-semibold' : ''}`}>
                Teammates
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAuditModalOpen(true)}
            title="Preview 21 CFR Part 11 session audit trail"
            className="w-full flex items-center justify-between px-gutter-sm py-gutter-sm rounded text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <span className="flex items-center gap-gutter-sm">
              <History className="w-[18px] h-[18px]" aria-hidden="true" />
              <span className="text-label-md whitespace-nowrap">Audit Log</span>
            </span>
            <span className="text-label-sm bg-neutral-container text-on-neutral-container px-1.5 py-0.5 rounded">
              Next
            </span>
          </button>
        </nav>
      </div>

      {/* User Menu */}
      <div className="p-gutter-lg border-t border-light-surface-variant flex items-center gap-gutter-sm">
        <div className="w-8 h-8 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
          <span className="text-label-sm font-semibold">DM</span>
        </div>
        <div className="min-w-0">
          <p className="text-title-sm text-light-on-surface truncate">Dana Mercer</p>
          <p className="text-label-sm text-light-on-surface-variant truncate">ClinOps Lead</p>
        </div>
      </div>
    </aside>
  );
}

export function TabletHeader() {
  const {
    activeView,
    setActiveView,
    studyScope,
    setStudyScope,
    pendingCount,
    lastSyncedLabel,
    isSyncing,
    triggerSync,
    setAuditModalOpen,
  } = useOversight();

  return (
    <header className="hidden md:flex lg:hidden bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-lg py-gutter-sm flex-col gap-gutter-sm">
      <div className="flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-7 h-7 rounded bg-light-primary text-light-on-primary flex items-center justify-center">
            <ClipboardCheck className="w-[18px] h-[18px]" aria-hidden="true" />
          </div>
          <span className="text-title-sm text-light-on-surface">Oversight Console</span>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <select
            aria-label="Study scope"
            value={studyScope}
            onChange={(e) => setStudyScope(e.target.value as StudyId)}
            className="rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-sm py-1 text-label-sm text-light-on-surface"
          >
            <option value="ALL">All studies (4)</option>
            {STUDIES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id}
              </option>
            ))}
          </select>
          <span className="text-label-sm text-light-on-surface-variant">{lastSyncedLabel}</span>
          <button
            type="button"
            aria-label="Refresh sync"
            onClick={triggerSync}
            className="p-1.5 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </div>

      <nav aria-label="Primary navigation" className="flex items-center gap-gutter-sm border-t border-light-surface-variant pt-gutter-xs">
        <button
          type="button"
          onClick={() => setActiveView('overview')}
          aria-current={activeView === 'overview' ? 'page' : undefined}
          className={`px-gutter-sm py-1.5 rounded text-label-sm whitespace-nowrap ${
            activeView === 'overview'
              ? 'bg-light-primary-tint text-light-on-primary-tint font-semibold'
              : 'text-light-on-surface hover:bg-light-surface-container-low'
          }`}
        >
          Overview
        </button>
        <button
          type="button"
          onClick={() => setActiveView('queue')}
          aria-current={activeView === 'queue' ? 'page' : undefined}
          className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-1.5 rounded text-label-sm whitespace-nowrap ${
            activeView === 'queue'
              ? 'bg-light-primary-tint text-light-on-primary-tint font-semibold'
              : 'text-light-on-surface hover:bg-light-surface-container-low'
          }`}
        >
          <span>Review Queue</span>
          <span className="px-1.5 py-0.5 rounded-full bg-light-primary-tint text-light-on-primary-tint text-label-sm tabular-nums">
            {pendingCount}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveView('teammates')}
          aria-current={activeView === 'teammates' ? 'page' : undefined}
          className={`px-gutter-sm py-1.5 rounded text-label-sm whitespace-nowrap ${
            activeView === 'teammates'
              ? 'bg-light-primary-tint text-light-on-primary-tint font-semibold'
              : 'text-light-on-surface hover:bg-light-surface-container-low'
          }`}
        >
          Teammates
        </button>
        <button
          type="button"
          onClick={() => setAuditModalOpen(true)}
          className="px-gutter-sm py-1.5 text-light-on-surface-variant hover:text-light-on-surface text-label-sm whitespace-nowrap"
        >
          Audit Log (Next)
        </button>
      </nav>
    </header>
  );
}

export function MobileBottomNav() {
  const { activeView, setActiveView, pendingCount } = useOversight();

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 bg-light-surface-container-lowest border-t border-light-outline-variant grid grid-cols-3 h-[60px] z-40"
    >
      <button
        type="button"
        onClick={() => setActiveView('overview')}
        aria-current={activeView === 'overview' ? 'page' : undefined}
        className={`flex flex-col items-center justify-center min-h-[44px] ${
          activeView === 'overview' ? 'text-light-primary' : 'text-light-on-surface-variant'
        }`}
      >
        <LayoutDashboard className="w-5 h-5" aria-hidden="true" />
        <span className={`text-label-sm ${activeView === 'overview' ? 'font-semibold' : ''}`}>
          Overview
        </span>
      </button>
      <button
        type="button"
        onClick={() => setActiveView('queue')}
        aria-current={activeView === 'queue' ? 'page' : undefined}
        className={`flex flex-col items-center justify-center min-h-[44px] ${
          activeView === 'queue' ? 'text-light-primary' : 'text-light-on-surface-variant'
        }`}
      >
        <Inbox className="w-5 h-5" aria-hidden="true" />
        <span className={`text-label-sm tabular-nums ${activeView === 'queue' ? 'font-semibold' : ''}`}>
          Queue ({pendingCount})
        </span>
      </button>
      <button
        type="button"
        onClick={() => setActiveView('teammates')}
        aria-current={activeView === 'teammates' ? 'page' : undefined}
        className={`flex flex-col items-center justify-center min-h-[44px] ${
          activeView === 'teammates' ? 'text-light-primary' : 'text-light-on-surface-variant'
        }`}
      >
        <Bot className="w-5 h-5" aria-hidden="true" />
        <span className={`text-label-sm ${activeView === 'teammates' ? 'font-semibold' : ''}`}>Teammates</span>
      </button>
    </nav>
  );
}
