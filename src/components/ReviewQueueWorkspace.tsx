import React, { useCallback, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bot,
  CheckCheck,
  CheckCircle2,
  CloudOff,
  FileText,
  FilterX,
  Languages,
  MoreHorizontal,
  Search,
  Send,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { STUDIES, useOversight } from '../context/OversightContext';
import { EscalationReasonKey, StudyId } from '../types/oversight';
import { GroupByOption, isBulkApproveEligible } from '../utils/queueUtils';
import { QueueItemRow } from './QueueItemRow';
import { ConfidenceBadge, ReviewStatusBadge } from './ui/Badge';
import { QueueWorkspaceSkeleton } from './ui/Skeleton';

const REASON_LABELS: Record<EscalationReasonKey, string> = {
  low_confidence: 'Low confidence',
  stalled_correction: 'Stalled (>5d)',
  credential_expiring: 'Credential expiring',
  conflicting_versions: 'Version conflict',
};

export function ReviewQueueWorkspace() {
  const {
    studyScope,
    setStudyScope,
    items,
    filteredItems,
    groupedItems,
    pendingCount,
    selectedItemId,
    setSelectedItemId,
    selectedItem,
    checkedIds,
    toggleCheckedId,
    toggleSelectAllVisible,
    filters,
    updateFilters,
    clearAllFilters,
    activeFilterCount,
    systemMode,
    triggerSync,
    approveItem,
    approveSelectedBulk,
    escalateToQa,
    sendSiteFollowUp,
    setCorrectModalOpen,
    setReassignModalOpen,
    setShortcutsModalOpen,
    setAuditModalOpen,
    resetDemoData,
  } = useOversight();

  // On tablet/mobile (<lg), track whether the detail view is open
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [mobileFilterSheetOpen, setMobileFilterSheetOpen] = useState(false);
  const [showOriginalLang, setShowOriginalLang] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [followUpDraft, setFollowUpDraft] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [docPreviewOpen, setDocPreviewOpen] = useState(false);

  const isReadOnly = systemMode === 'sync_error';

  const scopedTotalCount = useMemo(() => {
    const base = studyScope === 'ALL' ? items : items.filter((i) => i.studyId === studyScope);
    return base.length;
  }, [items, studyScope]);

  const tabCounts = useMemo(() => {
    const base = (studyScope === 'ALL' ? items : items.filter((i) => i.studyId === studyScope)).filter(
      (i) => filters.showResolved || i.status === 'pending'
    );
    return {
      all: base.length,
      tmf: base.filter((i) => i.teammateId === 'tmf').length,
      sites: base.filter((i) => i.teammateId === 'sites').length,
    };
  }, [items, studyScope, filters.showResolved]);

  const uniqueSites = useMemo(() => {
    return Array.from(new Set(items.map((i) => i.siteLabel))).sort();
  }, [items]);

  const uniqueTypes = useMemo(() => {
    return Array.from(new Set(items.map((i) => i.itemType))).sort();
  }, [items]);

  const bulkEligibility = useMemo(
    () => isBulkApproveEligible(items, checkedIds, isReadOnly),
    [items, checkedIds, isReadOnly]
  );
  const canBulkApprove = bulkEligibility.eligible;

  const allVisiblePendingSelected =
    filteredItems.some((i) => i.status === 'pending') &&
    filteredItems
      .filter((i) => i.status === 'pending')
      .every((i) => checkedIds.includes(i.id));

  const handleSelectRow = useCallback(
    (id: string) => {
      setSelectedItemId(id);
      setShowOriginalLang(false);
      setMoreMenuOpen(false);
      setComposerOpen(false);
      setMobileDetailOpen(true);
    },
    [setSelectedItemId]
  );

  const handleSendFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !followUpDraft.trim()) return;
    sendSiteFollowUp(selectedItem.id, followUpDraft.trim(), false);
    setFollowUpDraft('');
    setComposerOpen(false);
  };

  // Screen 5 #3: Full-pane error state
  if (systemMode === 'queue_error') {
    return (
      <main className="p-gutter-md md:p-gutter-xl flex-1 flex items-center justify-center min-h-[540px]">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-sm flex flex-col items-center justify-center text-center gap-gutter-md max-w-lg w-full">
          <AlertCircle className="w-8 h-8 text-light-error" aria-hidden="true" />
          <div className="flex flex-col gap-gutter-sm items-center">
            <h2 className="text-title-md text-light-on-surface">Unable to load Review Queue</h2>
            <p className="text-body-md text-light-on-surface-variant max-w-md">
              The Oversight API did not respond within 10 seconds. No review decisions were lost.
            </p>
          </div>
          <button
            type="button"
            onClick={triggerSync}
            className="px-gutter-md py-gutter-sm min-h-[40px] rounded bg-light-primary text-light-on-primary text-label-md hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            Retry connection
          </button>
        </div>
      </main>
    );
  }

  // Screen 5 #5: Loading skeletons
  if (systemMode === 'loading') {
    return <QueueWorkspaceSkeleton />;
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 w-full min-w-0">
      {/* Sync Error Banner on Queue */}
      {systemMode === 'sync_error' && (
        <div
          role="alert"
          className="bg-light-error-container text-light-on-error-container border-b border-light-error px-gutter-lg py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-sm">
            <CloudOff className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="text-label-md">
              Couldn&apos;t sync with the eTMF. Showing cached data (read-only until sync recovers).
            </span>
          </div>
          <button
            type="button"
            onClick={triggerSync}
            className="px-gutter-sm py-1 rounded bg-light-error text-light-on-error text-label-sm"
          >
            Retry
          </button>
        </div>
      )}

      {/* Mobile Header (Screen 6d vs 6e) */}
      {!mobileDetailOpen ? (
        <header className="md:hidden bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm">
          <div>
            <h1 className="text-title-md text-light-on-surface">Review Queue</h1>
            <p className="text-label-sm text-light-on-surface-variant tabular-nums">
              {filteredItems.length} of {scopedTotalCount} items
              {activeFilterCount > 0 ? ` · ${activeFilterCount} filter active` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileFilterSheetOpen((v) => !v)}
            className="inline-flex items-center gap-gutter-xs px-gutter-sm min-h-[44px] rounded border border-light-outline-variant bg-light-surface-container-low text-label-sm text-light-on-surface"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
          </button>
        </header>
      ) : (
        <header className="lg:hidden bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setMobileDetailOpen(false)}
            className="inline-flex items-center gap-gutter-xs min-h-[44px] pr-gutter-sm text-light-primary text-label-md font-medium"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            <span>Queue</span>
          </button>
          <span className="font-mono text-mono-sm text-light-on-surface-variant">
            {selectedItem?.id ?? ''}
          </span>
        </header>
      )}

      {/* Master-Detail Split Workspace */}
      <main className="flex-1 w-full min-w-0 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left Master List (Hidden on <lg when detail is open on tablet/mobile) */}
        <section
          aria-label="Review items list"
          className={`${
            mobileDetailOpen ? 'hidden lg:flex' : 'flex'
          } lg:col-span-5 border-r border-light-outline-variant bg-light-surface-container-lowest flex-col justify-between pb-[72px] md:pb-0`}
        >
          <div>
            {/* Underlined Teammate Scope Tabs */}
            <div className="px-gutter-md lg:px-gutter-lg pt-gutter-sm border-b border-light-surface-variant flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-lg">
                <button
                  type="button"
                  onClick={() => updateFilters({ teammateTab: 'all' })}
                  className={`pb-gutter-sm border-b-2 text-label-md transition-colors whitespace-nowrap ${
                    filters.teammateTab === 'all'
                      ? 'border-light-secondary font-semibold text-light-secondary'
                      : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  All <span className="tabular-nums font-normal">{tabCounts.all}</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateFilters({ teammateTab: 'tmf' })}
                  className={`pb-gutter-sm border-b-2 text-label-md transition-colors whitespace-nowrap ${
                    filters.teammateTab === 'tmf'
                      ? 'border-light-secondary font-semibold text-light-secondary'
                      : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  TMF <span className="tabular-nums font-normal">{tabCounts.tmf}</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateFilters({ teammateTab: 'sites' })}
                  className={`pb-gutter-sm border-b-2 text-label-md transition-colors whitespace-nowrap ${
                    filters.teammateTab === 'sites'
                      ? 'border-light-secondary font-semibold text-light-secondary'
                      : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  Sites <span className="tabular-nums font-normal">{tabCounts.sites}</span>
                </button>
              </div>

              <label className="hidden sm:inline-flex items-center gap-1.5 pb-gutter-sm text-label-sm text-light-on-surface-variant cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.showResolved}
                  onChange={(e) => updateFilters({ showResolved: e.target.checked })}
                  className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                />
                <span>Include resolved</span>
              </label>
            </div>

            {/* Filter Toolbar */}
            <div className="p-gutter-md border-b border-light-surface-variant flex flex-col gap-gutter-sm">
              <div className="relative flex items-center">
                <Search
                  className="w-[18px] h-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search document name, site, or ID"
                  value={filters.search}
                  onChange={(e) => updateFilters({ search: e.target.value })}
                  placeholder="Search document, site, or ID…"
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-low pl-9 pr-gutter-sm py-2 text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                />
              </div>

              {/* Filter Chips / Interactive Selects (hidden on xs unless sheet open, shown md+) */}
              <div className="hidden md:flex flex-wrap items-center gap-gutter-xs">
                <select
                  aria-label="Filter by study"
                  value={studyScope}
                  onChange={(e) => setStudyScope(e.target.value as StudyId)}
                  className={`rounded-full px-gutter-sm py-1 text-label-sm border focus:outline-none focus:ring-2 focus:ring-light-primary ${
                    studyScope !== 'ALL'
                      ? 'bg-light-primary-tint text-light-on-primary-tint border-light-primary/30'
                      : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant'
                  }`}
                >
                  <option value="ALL">Study: All (4)</option>
                  {STUDIES.map((s) => (
                    <option key={s.id} value={s.id}>
                      Study: {s.id}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by site"
                  value={filters.site}
                  onChange={(e) => updateFilters({ site: e.target.value })}
                  className={`max-w-[160px] rounded-full px-gutter-sm py-1 text-label-sm border focus:outline-none focus:ring-2 focus:ring-light-primary ${
                    filters.site !== 'all'
                      ? 'bg-light-primary-tint text-light-on-primary-tint border-light-primary/30'
                      : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant'
                  }`}
                >
                  <option value="all">Site: All</option>
                  {uniqueSites.map((site) => (
                    <option key={site} value={site}>
                      {site}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by item type"
                  value={filters.itemType}
                  onChange={(e) => updateFilters({ itemType: e.target.value })}
                  className={`max-w-[155px] rounded-full px-gutter-sm py-1 text-label-sm border focus:outline-none focus:ring-2 focus:ring-light-primary ${
                    filters.itemType !== 'all'
                      ? 'bg-light-primary-tint text-light-on-primary-tint border-light-primary/30'
                      : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant'
                  }`}
                >
                  <option value="all">Item type: All</option>
                  {uniqueTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by confidence"
                  value={filters.confidence}
                  onChange={(e) =>
                    updateFilters({
                      confidence: e.target.value as 'all' | 'high' | 'med_low' | 'low',
                    })
                  }
                  className={`rounded-full px-gutter-sm py-1 text-label-sm border focus:outline-none focus:ring-2 focus:ring-light-primary ${
                    filters.confidence !== 'all'
                      ? 'bg-warning-container text-on-warning-container border-warning/20'
                      : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant'
                  }`}
                >
                  <option value="all">Confidence: All</option>
                  <option value="med_low">Confidence: Med/Low</option>
                  <option value="low">Confidence: Low (&lt;65%)</option>
                  <option value="high">Confidence: High (≥90%)</option>
                </select>

                {filters.reason !== 'all' && (
                  <button
                    type="button"
                    onClick={() => updateFilters({ reason: 'all' })}
                    className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full bg-info-container text-on-info-container border border-info/20 text-label-sm"
                  >
                    <span>Reason: {REASON_LABELS[filters.reason]}</span>
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Results Count, Sort & Clear */}
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs">
                <div className="flex items-center gap-gutter-sm">
                  <span className="text-label-sm text-light-on-surface-variant tabular-nums">
                    {filteredItems.length} of {scopedTotalCount} items
                    {activeFilterCount > 0 ? ` · ${activeFilterCount} filter active` : ''}
                  </span>
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="text-label-sm text-light-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded"
                    >
                      Clear all filters
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <label className="flex items-center gap-gutter-xs text-label-sm text-light-on-surface-variant">
                    <span>Group:</span>
                    <select
                      aria-label="Group queue"
                      value={filters.groupBy}
                      onChange={(e) =>
                        updateFilters({
                          groupBy: e.target.value as GroupByOption,
                        })
                      }
                      className="rounded border border-light-outline-variant bg-light-surface-container-lowest py-0.5 px-gutter-xs text-label-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                    >
                      <option value="none">None</option>
                      <option value="study">Study</option>
                      <option value="confidence">Confidence tier</option>
                      <option value="teammate">AI Teammate</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-gutter-xs text-label-sm text-light-on-surface-variant">
                    <span>Sort:</span>
                    <select
                      aria-label="Sort queue"
                      value={filters.sortBy}
                      onChange={(e) =>
                        updateFilters({
                          sortBy: e.target.value as 'urgency' | 'confidence_asc' | 'oldest' | 'study',
                        })
                      }
                      className="rounded border border-light-outline-variant bg-light-surface-container-lowest py-0.5 px-gutter-xs text-label-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                    >
                      <option value="urgency">Urgency (default)</option>
                      <option value="confidence_asc">Confidence low → high</option>
                      <option value="oldest">Oldest first</option>
                      <option value="study">Study</option>
                    </select>
                  </label>
                </div>
              </div>
            </div>

            {/* Bulk Action Bar (Desktop & Tablet) */}
            <div className="hidden md:flex px-gutter-md py-gutter-sm bg-light-surface-container-low border-b border-light-outline-variant items-center justify-between gap-gutter-sm">
              <label className="flex items-center gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={allVisiblePendingSelected}
                  onChange={toggleSelectAllVisible}
                  aria-label="Select all visible items"
                  className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                />
                <span className="text-label-sm text-light-on-surface-variant tabular-nums">
                  {checkedIds.length > 0 ? `${checkedIds.length} selected` : 'Select items'}
                </span>
              </label>

              <div className="relative group">
                <button
                  type="button"
                  disabled={!canBulkApprove}
                  onClick={approveSelectedBulk}
                  title={bulkEligibility.reason ?? 'Approve all selected high-confidence items'}
                  className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded border text-label-sm transition-colors ${
                    canBulkApprove
                      ? 'bg-light-primary text-light-on-primary border-light-primary hover:bg-light-primary-container cursor-pointer'
                      : 'bg-light-surface-container-high text-light-on-surface-variant border-light-outline-variant cursor-not-allowed'
                  }`}
                >
                  <CheckCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Approve selected</span>
                </button>
                {!canBulkApprove && bulkEligibility.reason && (
                  <div
                    role="tooltip"
                    className="hidden group-hover:block absolute right-0 top-full mt-1 w-64 p-gutter-sm rounded bg-light-inverse-surface text-light-inverse-on-surface text-label-sm z-20 shadow-md"
                  >
                    {bulkEligibility.reason}
                  </div>
                )}
              </div>
            </div>

            {/* Queue List Rows or Empty States */}
            {filteredItems.length === 0 ? (
              <div className="p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-md">
                {pendingCount === 0 && !filters.showResolved ? (
                  <>
                    <span className="w-10 h-10 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                    </span>
                    <div className="flex flex-col gap-gutter-xs items-center">
                      <h3 className="text-title-md text-light-on-surface">All caught up</h3>
                      <p className="text-body-md text-light-on-surface-variant">
                        No items await your judgment. Everything else was filed autonomously.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-gutter-sm justify-center">
                      <button
                        type="button"
                        onClick={() => setAuditModalOpen(true)}
                        className="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary text-label-md"
                      >
                        View Audit Log
                      </button>
                      <button
                        type="button"
                        onClick={resetDemoData}
                        className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-label-md text-light-on-surface"
                      >
                        Restore sample queue
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <FilterX className="w-8 h-8 text-light-on-surface-variant" aria-hidden="true" />
                    <div className="flex flex-col gap-gutter-xs items-center">
                      <h3 className="text-title-md text-light-on-surface">
                        No items match these filters
                      </h3>
                      <p className="text-body-md text-light-on-surface-variant">
                        {pendingCount} items exist in the queue, but none match your active filters.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="px-gutter-md py-gutter-sm min-h-[40px] rounded border border-light-outline-variant bg-light-surface-container-lowest text-label-md text-light-on-surface hover:bg-light-surface-container-low"
                    >
                      Clear all filters
                    </button>
                  </>
                )}
              </div>
            ) : filters.groupBy === 'none' ? (
              <ul
                className="divide-y divide-light-surface-variant"
                role="listbox"
                aria-label="Items awaiting review"
              >
                {filteredItems.map((item) => (
                  <QueueItemRow
                    key={item.id}
                    item={item}
                    isSelected={item.id === selectedItemId}
                    isChecked={checkedIds.includes(item.id)}
                    onSelect={handleSelectRow}
                    onToggleCheck={toggleCheckedId}
                  />
                ))}
              </ul>
            ) : (
              <div className="divide-y divide-light-outline-variant">
                {groupedItems.map((group) => (
                  <div key={group.groupKey}>
                    <div className="px-gutter-md py-2 bg-light-surface-container-low border-b border-light-surface-variant flex items-center justify-between">
                      <span className="text-label-sm font-semibold text-light-on-surface">
                        {group.groupLabel}
                      </span>
                      <span className="text-label-sm text-light-on-surface-variant tabular-nums">
                        {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                    <ul
                      className="divide-y divide-light-surface-variant"
                      role="listbox"
                      aria-label={`Items in ${group.groupLabel}`}
                    >
                      {group.items.map((item) => (
                        <QueueItemRow
                          key={item.id}
                          item={item}
                          isSelected={item.id === selectedItemId}
                          isChecked={checkedIds.includes(item.id)}
                          onSelect={handleSelectRow}
                          onToggleCheck={toggleCheckedId}
                        />
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Keyboard Shortcut Hints Footer */}
          <footer className="hidden lg:flex px-gutter-md py-gutter-sm bg-light-surface-container-low border-t border-light-outline-variant flex-wrap items-center gap-gutter-md text-label-sm text-light-on-surface-variant">
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm">
                J
              </kbd>
              /
              <kbd className="px-1.5 py-0.5 rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm">
                K
              </kbd>{' '}
              Next/Prev
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm">
                A
              </kbd>{' '}
              Approve
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm">
                C
              </kbd>{' '}
              Correct
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm">
                R
              </kbd>{' '}
              Reassign
            </span>
            <button
              type="button"
              onClick={() => setShortcutsModalOpen(true)}
              className="hover:text-light-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded"
            >
              <kbd className="px-1.5 py-0.5 rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm">
                ?
              </kbd>{' '}
              Shortcuts
            </button>
          </footer>
        </section>

        {/* Right Detail Pane */}
        <section
          aria-label="Review item detail"
          className={`${
            mobileDetailOpen ? 'flex' : 'hidden lg:flex'
          } lg:col-span-7 bg-light-surface p-gutter-md md:p-gutter-lg lg:p-gutter-xl flex-col gap-gutter-md lg:gap-gutter-lg pb-[84px] lg:pb-gutter-xl`}
        >
          {!selectedItem ? (
            <div className="flex-1 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-md min-h-[360px]">
              {pendingCount === 0 ? (
                <>
                  <span className="w-10 h-10 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                  </span>
                  <h2 className="text-title-md text-light-on-surface">All caught up</h2>
                  <p className="text-body-md text-light-on-surface-variant max-w-md">
                    All items in the Review Queue have been processed. Everything else was filed autonomously.
                  </p>
                </>
              ) : (
                <>
                  <FilterX className="w-8 h-8 text-light-on-surface-variant" aria-hidden="true" />
                  <h2 className="text-title-md text-light-on-surface">No item selected</h2>
                  <p className="text-body-md text-light-on-surface-variant">
                    Adjust your filters or select an item from the queue to inspect AI evidence and take action.
                  </p>
                </>
              )}
            </div>
          ) : (
            <>
              {/* Detail Header (Primary Teal Card on Desktop, Clean Card on Mobile) */}
              <header className="bg-light-primary text-light-on-primary rounded-lg p-gutter-md md:p-gutter-lg lg:p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-start justify-between gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      <span className="font-mono text-mono-sm text-light-on-primary-container">
                        {selectedItem.id}
                      </span>
                      <ReviewStatusBadge status={selectedItem.status} />
                      <ConfidenceBadge
                        score={selectedItem.confidenceScore}
                        tier={selectedItem.confidenceTier}
                        verbose
                      />
                    </div>
                    <h2 className="font-editorial text-headline-lg text-light-on-primary">
                      {selectedItem.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-gutter-xs">
                      <span className="px-gutter-sm py-0.5 rounded bg-light-on-primary/15 border border-light-on-primary/20 font-mono text-mono-sm text-light-on-primary">
                        {selectedItem.studyId}
                      </span>
                      <span className="px-gutter-sm py-0.5 rounded bg-light-on-primary/15 border border-light-on-primary/20 text-label-sm text-light-on-primary">
                        {selectedItem.siteLabel}
                      </span>
                      <span className="px-gutter-sm py-0.5 rounded bg-light-on-primary/15 border border-light-on-primary/20 text-label-sm text-light-on-primary-container">
                        {selectedItem.teammateName}
                      </span>
                    </div>
                  </div>

                  {/* Desktop & Tablet Primary Actions */}
                  <div className="hidden md:flex flex-wrap items-center gap-gutter-sm relative">
                    <button
                      type="button"
                      disabled={isReadOnly || selectedItem.status !== 'pending'}
                      onClick={() => approveItem(selectedItem.id)}
                      className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[36px] rounded bg-light-surface-container-lowest text-light-primary hover:bg-light-primary-tint disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-100 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-on-primary focus-visible:ring-offset-2 focus-visible:ring-offset-light-primary font-medium"
                    >
                      <CheckCircle2 className="w-[18px] h-[18px]" aria-hidden="true" />
                      <span className="text-label-md">
                        {selectedItem.status === 'pending' ? 'Approve' : 'Approved'}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={isReadOnly || selectedItem.status !== 'pending'}
                      onClick={() => setCorrectModalOpen(true)}
                      className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[36px] rounded bg-light-on-primary/10 border border-light-on-primary/25 text-light-on-primary hover:bg-light-on-primary/20 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-on-primary"
                    >
                      <span className="text-label-md">Correct…</span>
                    </button>
                    <button
                      type="button"
                      disabled={isReadOnly || selectedItem.status !== 'pending'}
                      onClick={() => setReassignModalOpen(true)}
                      className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-[36px] rounded bg-light-on-primary/10 border border-light-on-primary/25 text-light-on-primary hover:bg-light-on-primary/20 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-on-primary"
                    >
                      <span className="text-label-md">Reassign…</span>
                    </button>
                    <div className="relative">
                      <button
                        type="button"
                        aria-label="More actions"
                        aria-expanded={moreMenuOpen}
                        onClick={() => setMoreMenuOpen((v) => !v)}
                        className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-on-primary/10 border border-light-on-primary/25 text-light-on-primary hover:bg-light-on-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-on-primary"
                      >
                        <MoreHorizontal className="w-[18px] h-[18px]" aria-hidden="true" />
                      </button>
                      {moreMenuOpen && (
                        <div className="absolute right-0 mt-1 w-48 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-lg py-1 z-30 text-light-on-surface">
                          <button
                            type="button"
                            disabled={isReadOnly || selectedItem.status !== 'pending'}
                            onClick={() => {
                              setMoreMenuOpen(false);
                              escalateToQa(selectedItem.id);
                            }}
                            className="w-full text-left px-3 py-2 text-label-md hover:bg-light-surface-container-low disabled:opacity-50"
                          >
                            Escalate to QA
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMoreMenuOpen(false);
                              setDocPreviewOpen(true);
                            }}
                            className="w-full text-left px-3 py-2 text-label-md hover:bg-light-surface-container-low"
                          >
                            Inspect full document
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </header>

              {/* 1. What the AI Did + 2. Why (Evidence) */}
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex flex-col gap-gutter-sm">
                  <h3 className="text-title-md text-light-on-surface">1. What the AI did</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md bg-light-surface-container-low p-gutter-md rounded border border-light-surface-variant">
                    <div>
                      <span className="text-label-sm text-light-on-surface-variant block">
                        Proposed classification
                      </span>
                      <span className="text-title-sm text-light-on-surface">
                        {selectedItem.proposedClassification}
                      </span>
                      <span className="text-label-sm text-light-on-surface-variant block mt-1">
                        {selectedItem.tmfZonePath}
                      </span>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-label-sm text-light-on-surface-variant">
                          Confidence score
                        </span>
                        <span
                          className={`text-title-sm tabular-nums ${
                            selectedItem.confidenceTier === 'high'
                              ? 'text-success'
                              : selectedItem.confidenceTier === 'low'
                              ? 'text-light-error'
                              : 'text-on-warning-container'
                          }`}
                        >
                          {selectedItem.confidenceScore}%
                        </span>
                      </div>
                      <div className="w-full h-2 bg-light-surface-container rounded-full overflow-hidden mb-2">
                        <div
                          className={`h-full rounded-full ${
                            selectedItem.confidenceTier === 'high'
                              ? 'bg-success'
                              : selectedItem.confidenceTier === 'low'
                              ? 'bg-light-error'
                              : 'bg-warning'
                          }`}
                          style={{ width: `${selectedItem.confidenceScore}%` }}
                        />
                      </div>
                      <span className="text-label-sm text-light-on-surface-variant block">
                        Alternative considered: {selectedItem.alternativeConsidered}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-surface-variant">
                  <h3 className="text-title-md text-light-on-surface">
                    2. Why (evidence &amp; uncertainty)
                  </h3>
                  <ul className="flex flex-col gap-gutter-sm text-body-md text-light-on-surface">
                    {selectedItem.evidence.map((ev, idx) =>
                      ev.type === 'positive' ? (
                        <li key={idx} className="flex items-start gap-gutter-sm">
                          <CheckCircle2
                            className="w-[18px] h-[18px] text-success mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {ev.highlightToken && ev.text.includes(ev.highlightToken) ? (
                              <>
                                {ev.text.split(ev.highlightToken)[0]}
                                <span className="bg-light-primary-tint px-1 rounded font-mono text-mono-sm">
                                  {ev.highlightToken}
                                </span>
                                {ev.text.split(ev.highlightToken)[1]}
                              </>
                            ) : (
                              ev.text
                            )}
                          </span>
                        </li>
                      ) : (
                        <li
                          key={idx}
                          className="flex items-start gap-gutter-sm bg-warning-container/60 border border-warning/20 rounded p-gutter-sm"
                        >
                          <AlertTriangle
                            className="w-[18px] h-[18px] text-warning mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="text-on-warning-container">
                            {ev.text.startsWith('Key uncertainty:') ? (
                              <>
                                <strong>Key uncertainty:</strong>
                                {ev.text.replace('Key uncertainty:', '')}
                              </>
                            ) : (
                              ev.text
                            )}
                          </span>
                        </li>
                      )
                    )}
                  </ul>
                </div>
              </article>

              {/* 3. Document Viewer + 4. Site Correspondence */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-md">
                <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <h3 className="text-title-sm text-light-on-surface">3. Document</h3>
                      {selectedItem.translationBadge && (
                        <button
                          type="button"
                          onClick={() => setShowOriginalLang((v) => !v)}
                          className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded bg-info-container text-on-info-container text-label-sm hover:opacity-90"
                        >
                          <Languages className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {showOriginalLang ? 'Show English' : selectedItem.translationBadge}
                          </span>
                        </button>
                      )}
                    </div>
                    <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between text-label-sm text-light-on-surface-variant gap-2">
                        <span className="font-mono text-mono-sm text-light-on-surface truncate">
                          {selectedItem.fileName}
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {selectedItem.documentPages} pages · {selectedItem.documentSize}
                        </span>
                      </div>
                      <div className="bg-light-surface-container-lowest border border-light-surface-variant rounded p-gutter-sm text-body-md text-light-on-surface">
                        <p className="text-label-sm text-light-on-surface-variant mb-1">
                          {showOriginalLang && selectedItem.excerptOriginalLabel
                            ? selectedItem.excerptOriginalLabel
                            : selectedItem.excerptPageLabel}
                        </p>
                        {showOriginalLang && selectedItem.excerptOriginal ? (
                          <p>{selectedItem.excerptOriginal}</p>
                        ) : (
                          <p>
                            {selectedItem.excerptTranslated}
                            <mark className="bg-warning-container text-on-warning-container px-1 rounded">
                              {selectedItem.excerptHighlight}
                            </mark>
                            …”
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setDocPreviewOpen(true)}
                      className="inline-flex items-center gap-1 text-label-sm text-light-primary hover:underline"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Inspect full document ({selectedItem.documentPages}p)</span>
                    </button>
                  </div>
                </article>

                <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <h3 className="text-title-sm text-light-on-surface">4. Site correspondence</h3>
                      <span className="text-label-sm text-light-on-surface-variant">
                        {selectedItem.nextReminderLabel}
                      </span>
                    </div>

                    {selectedItem.correspondence.length === 0 ? (
                      <div className="bg-light-surface-container-low border border-light-surface-variant rounded p-gutter-sm text-body-md text-light-on-surface-variant">
                        No site outreach sent yet for this document.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-gutter-xs max-h-[220px] overflow-y-auto">
                        {selectedItem.correspondence.map((msg) => (
                          <div
                            key={msg.id}
                            className={`rounded p-gutter-sm border ${
                              msg.isAi
                                ? 'bg-light-primary-tint/60 border-light-primary/20'
                                : 'bg-light-surface-container-low border-light-surface-variant'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1 gap-2">
                              <span
                                className={`inline-flex items-center gap-1 text-label-sm font-medium ${
                                  msg.isAi ? 'text-light-on-primary-tint' : 'text-light-on-surface'
                                }`}
                              >
                                {msg.isAi && <Bot className="w-3.5 h-3.5" aria-hidden="true" />}
                                <span>{msg.sender}</span>
                              </span>
                              <span className="font-mono text-mono-sm text-light-on-surface-variant shrink-0">
                                {msg.timestampUtc}
                              </span>
                            </div>
                            <p className="text-body-md text-light-on-surface">{msg.body}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {composerOpen && (
                      <form onSubmit={handleSendFollowUp} className="flex gap-gutter-xs pt-1">
                        <input
                          type="text"
                          value={followUpDraft}
                          onChange={(e) => setFollowUpDraft(e.target.value)}
                          placeholder={`Message ${selectedItem.siteShortLabel}…`}
                          className="flex-1 rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm py-1.5 text-body-md focus:border-light-primary focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!followUpDraft.trim() || isReadOnly}
                          className="inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded bg-light-primary text-light-on-primary text-label-sm disabled:opacity-50"
                        >
                          <Send className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Send</span>
                        </button>
                      </form>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-gutter-xs">
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => setComposerOpen((v) => !v)}
                      className="text-label-sm text-light-primary hover:underline disabled:opacity-50"
                    >
                      {composerOpen ? 'Cancel reply' : 'Send follow-up'}
                    </button>
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() =>
                        sendSiteFollowUp(
                          selectedItem.id,
                          `Escalated stalled correspondence for ${selectedItem.fileName} to CRA Lead.`,
                          true
                        )
                      }
                      className="text-label-sm text-light-error hover:underline disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-error rounded"
                    >
                      Escalate stuck thread
                    </button>
                  </div>
                </article>
              </div>

              {/* 5. Audit Timeline (21 CFR Part 11) */}
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between">
                  <h3 className="text-title-md text-light-on-surface">
                    5. Audit timeline (21 CFR Part 11)
                  </h3>
                  <span className="text-label-sm text-light-on-surface-variant">
                    Immutable record · UTC
                  </span>
                </div>
                <ol className="border-l-2 border-light-outline-variant ml-2 pl-gutter-md flex flex-col gap-gutter-sm text-body-md">
                  {selectedItem.auditTimeline.map((ev) => {
                    const dotColor =
                      ev.tone === 'success'
                        ? 'bg-success'
                        : ev.tone === 'info'
                        ? 'bg-info'
                        : ev.tone === 'warning'
                        ? 'bg-warning'
                        : ev.tone === 'error'
                        ? 'bg-light-error'
                        : ev.tone === 'neutral'
                        ? 'bg-neutral'
                        : 'bg-light-primary';
                    return (
                      <li key={ev.id} className="relative">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${dotColor} absolute -left-[21px] top-1.5`}
                        />
                        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                          <span className="font-medium text-light-on-surface">
                            {ev.actor} · {ev.action}
                          </span>
                          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                            {ev.timestampUtc}
                          </span>
                        </div>
                        <p className="text-label-sm text-light-on-surface-variant">{ev.outcome}</p>
                      </li>
                    );
                  })}
                </ol>
              </article>
            </>
          )}
        </section>
      </main>

      {/* Mobile Filter Bottom Sheet (Screen 6d) */}
      {mobileFilterSheetOpen && (
        <div className="md:hidden fixed inset-x-0 bottom-[60px] bg-light-surface-container-lowest border-t border-light-outline-variant rounded-t-lg p-gutter-md shadow-lg z-50 flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <span className="text-title-sm text-light-on-surface">Filter Review Queue</span>
            <button
              type="button"
              aria-label="Close filters"
              onClick={() => setMobileFilterSheetOpen(false)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-light-on-surface-variant"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <select
              aria-label="Mobile study filter"
              value={studyScope}
              onChange={(e) => setStudyScope(e.target.value as StudyId)}
              className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-sm py-2 text-body-md"
            >
              <option value="ALL">Study: All (4)</option>
              {STUDIES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} · {s.phase}
                </option>
              ))}
            </select>

            <select
              aria-label="Mobile confidence filter"
              value={filters.confidence}
              onChange={(e) =>
                updateFilters({
                  confidence: e.target.value as 'all' | 'high' | 'med_low' | 'low',
                })
              }
              className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-sm py-2 text-body-md"
            >
              <option value="all">Confidence: All</option>
              <option value="med_low">Confidence: Med/Low (&lt;90%)</option>
              <option value="low">Confidence: Low (&lt;65%)</option>
              <option value="high">Confidence: High (≥90%)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={() => {
                clearAllFilters();
                setMobileFilterSheetOpen(false);
              }}
              className="min-h-[44px] rounded border border-light-outline-variant text-label-md text-light-on-surface"
            >
              Clear all
            </button>
            <button
              type="button"
              onClick={() => setMobileFilterSheetOpen(false)}
              className="min-h-[44px] rounded bg-light-primary text-light-on-primary text-label-md"
            >
              Apply filters
            </button>
          </div>
        </div>
      )}

      {/* Mobile & Tablet Sticky Action Bar when Detail View is Open (Screen 6e) */}
      {mobileDetailOpen && selectedItem && (
        <footer className="lg:hidden fixed bottom-0 inset-x-0 bg-light-surface-container-lowest border-t border-light-outline-variant p-gutter-sm grid grid-cols-3 gap-gutter-sm z-50">
          <button
            type="button"
            disabled={isReadOnly || selectedItem.status !== 'pending'}
            onClick={() => setCorrectModalOpen(true)}
            className="min-h-[44px] rounded border border-light-outline-variant bg-light-surface-container-lowest text-label-md text-light-on-surface disabled:opacity-50"
          >
            Correct…
          </button>
          <button
            type="button"
            disabled={isReadOnly || selectedItem.status !== 'pending'}
            onClick={() => setReassignModalOpen(true)}
            className="min-h-[44px] rounded border border-light-outline-variant bg-light-surface-container-lowest text-label-md text-light-on-surface disabled:opacity-50"
          >
            Reassign…
          </button>
          <button
            type="button"
            disabled={isReadOnly || selectedItem.status !== 'pending'}
            onClick={() => approveItem(selectedItem.id)}
            className="min-h-[44px] rounded bg-light-primary text-label-md text-light-on-primary font-semibold disabled:opacity-50"
          >
            {selectedItem.status === 'pending' ? 'Approve' : 'Approved'}
          </button>
        </footer>
      )}

      {/* Document Full Inspection Modal */}
      {docPreviewOpen && selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-preview-title"
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-gutter-md"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg max-w-2xl w-full shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
            <header className="px-gutter-lg py-gutter-md border-b border-light-surface-variant bg-light-surface-container-low flex items-center justify-between">
              <div>
                <h3 id="doc-preview-title" className="text-title-md text-light-on-surface font-mono">
                  {selectedItem.fileName}
                </h3>
                <p className="text-label-sm text-light-on-surface-variant">
                  {selectedItem.studyId} · {selectedItem.siteLabel} · {selectedItem.documentPages} pages
                </p>
              </div>
              <button
                type="button"
                aria-label="Close document preview"
                onClick={() => setDocPreviewOpen(false)}
                className="p-gutter-sm rounded text-light-on-surface-variant hover:bg-light-surface-container"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </header>
            <div className="p-gutter-lg overflow-y-auto flex flex-col gap-gutter-md bg-light-surface-container-low">
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between border-b border-light-surface-variant pb-2">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    Page 1 of {selectedItem.documentPages}
                  </span>
                  <span className="text-label-sm text-light-primary font-medium">
                    {selectedItem.proposedClassification} ({selectedItem.tmfCode})
                  </span>
                </div>
                <p className="text-body-md text-light-on-surface">
                  <strong>Study Protocol:</strong> {selectedItem.studyId} ·{' '}
                  <strong>Investigator Site:</strong> {selectedItem.siteLabel}
                </p>
                <p className="text-body-md text-light-on-surface-variant">
                  {selectedItem.evidence[0]?.text}
                </p>
              </div>
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {selectedItem.excerptPageLabel}
                </span>
                <p className="text-body-md text-light-on-surface">
                  {selectedItem.excerptTranslated}
                  <mark className="bg-warning-container text-on-warning-container px-1 rounded">
                    {selectedItem.excerptHighlight}
                  </mark>
                  …”
                </p>
              </div>
            </div>
            <footer className="px-gutter-lg py-gutter-md border-t border-light-surface-variant flex justify-end">
              <button
                type="button"
                onClick={() => setDocPreviewOpen(false)}
                className="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary text-label-md"
              >
                Close preview
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
