import React, {
  createContext,
  useCallback,
  useContext,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  INITIAL_ACTIVITY_FEED,
  INITIAL_REVIEW_ITEMS,
  STUDIES,
  TEAMMATES,
} from '../data/mockOversightData';
import { oversightApi } from '../services/oversightApi';
import {
  countActiveFilters,
  filterAndSortReviewItems,
  GroupedReviewItems,
  groupReviewItems,
  isBulkApproveEligible,
} from '../utils/queueUtils';
import {
  ActivityFeedItem,
  AuditEvent,
  DateRangeOption,
  EscalationReasonKey,
  QueueFilters,
  ReviewItem,
  StudyId,
  SystemMode,
  TeammateId,
  ToastNotification,
} from '../types/oversight';

export type ActiveView = 'overview' | 'queue' | 'teammates';

interface PersistedState {
  items: ReviewItem[];
  activityFeed: ActivityFeedItem[];
  studyScope: StudyId;
  dateRange: DateRangeOption;
  selectedItemId: string | null;
}

const STORAGE_KEY = 'oversight_console_state_v1';

const DEFAULT_FILTERS: QueueFilters = {
  teammateTab: 'all',
  search: '',
  site: 'all',
  itemType: 'all',
  confidence: 'all',
  reason: 'all',
  showResolved: false,
  sortBy: 'urgency',
  groupBy: 'none',
};

function nowUtcFormatted(): string {
  const d = new Date();
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const min = String(d.getUTCMinutes()).padStart(2, '0');
  const sec = String(d.getUTCSeconds()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}:${sec} UTC`;
}

function nowShortUtc(): string {
  const d = new Date();
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const min = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${min} UTC`;
}

interface OversightContextValue {
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  studyScope: StudyId;
  setStudyScope: (study: StudyId) => void;
  dateRange: DateRangeOption;
  setDateRange: (range: DateRangeOption) => void;
  items: ReviewItem[];
  filteredItems: ReviewItem[];
  groupedItems: GroupedReviewItems[];
  pendingCount: number;
  scopedPendingItems: ReviewItem[];
  selectedItemId: string | null;
  setSelectedItemId: (id: string | null) => void;
  selectedItem: ReviewItem | null;
  checkedIds: string[];
  toggleCheckedId: (id: string) => void;
  toggleSelectAllVisible: () => void;
  clearCheckedIds: () => void;
  filters: QueueFilters;
  updateFilters: (partial: Partial<QueueFilters>) => void;
  clearAllFilters: () => void;
  activeFilterCount: number;
  systemMode: SystemMode;
  setSystemMode: (mode: SystemMode) => void;
  lastSyncedLabel: string;
  isSyncing: boolean;
  triggerSync: () => void;
  activityFeed: ActivityFeedItem[];
  toasts: ToastNotification[];
  dismissToast: (id: string) => void;
  ariaLiveMessage: string;
  // Action drawers / modals
  correctModalOpen: boolean;
  setCorrectModalOpen: (open: boolean) => void;
  reassignModalOpen: boolean;
  setReassignModalOpen: (open: boolean) => void;
  shortcutsModalOpen: boolean;
  setShortcutsModalOpen: (open: boolean) => void;
  auditModalOpen: boolean;
  setAuditModalOpen: (open: boolean) => void;
  simulateNextSaveFailure: boolean;
  setSimulateNextSaveFailure: (v: boolean) => void;
  // Domain Actions
  approveItem: (itemId: string) => void;
  approveSelectedBulk: () => void;
  undoApprove: (itemId: string) => void;
  retryFailedSave: () => void;
  correctItem: (
    itemId: string,
    classificationCode: string,
    classificationName: string,
    tmfZonePath: string,
    reason: string,
    improveForStudy: boolean
  ) => void;
  reassignItem: (itemId: string, assignee: string, handoffNote: string) => void;
  escalateToQa: (itemId: string) => void;
  sendSiteFollowUp: (itemId: string, message: string, escalate?: boolean) => void;
  navigateToQueueWithFilter: (opts?: { teammateTab?: 'all' | TeammateId; reason?: 'all' | EscalationReasonKey }) => void;
  resetDemoData: () => void;
  sessionAuditEvents: (AuditEvent & { itemId: string; fileName: string })[];
}

const OversightContext = createContext<OversightContextValue | null>(null);

function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (Array.isArray(parsed.items) && parsed.items.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage read error
  }
  return {
    items: INITIAL_REVIEW_ITEMS,
    activityFeed: INITIAL_ACTIVITY_FEED,
    studyScope: 'ALL',
    dateRange: '30d',
    selectedItemId: INITIAL_REVIEW_ITEMS[0].id,
  };
}

export function OversightProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadPersistedState(), []);

  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [studyScope, setStudyScope] = useState<StudyId>(initial.studyScope);
  const [dateRange, setDateRange] = useState<DateRangeOption>(initial.dateRange);
  const [items, setItems] = useState<ReviewItem[]>(initial.items);
  const [activityFeed, setActivityFeed] = useState<ActivityFeedItem[]>(initial.activityFeed);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(initial.selectedItemId);
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [filters, setFilters] = useState<QueueFilters>(DEFAULT_FILTERS);
  const [systemMode, setSystemMode] = useState<SystemMode>('normal');
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string>('Last synced 2 min ago');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [ariaLiveMessage, setAriaLiveMessage] = useState<string>('');

  const [correctModalOpen, setCorrectModalOpen] = useState(false);
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [simulateNextSaveFailure, setSimulateNextSaveFailure] = useState(false);

  const undoSnapshotsRef = useRef<
    Map<string, { items: ReviewItem[]; activityFeed: ActivityFeedItem[] }>
  >(new Map());
  const pendingRetryRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        items,
        activityFeed,
        studyScope,
        dateRange,
        selectedItemId,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [items, activityFeed, studyScope, dateRange, selectedItemId]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastNotification, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
    return id;
  }, []);

  // Countdown tick for undo toasts
  useEffect(() => {
    const hasUndo = toasts.some((t) => t.variant === 'undo' && (t.countdownSeconds ?? 0) > 0);
    if (!hasUndo) return;
    const timer = window.setInterval(() => {
      setToasts((prev) =>
        prev
          .map((t) =>
            t.variant === 'undo' && t.countdownSeconds !== undefined
              ? { ...t, countdownSeconds: t.countdownSeconds - 1 }
              : t
          )
          .filter((t) => !(t.variant === 'undo' && (t.countdownSeconds ?? 0) <= 0))
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, [toasts]);

  const scopedItems = useMemo(() => {
    if (studyScope === 'ALL') return items;
    return items.filter((item) => item.studyId === studyScope);
  }, [items, studyScope]);

  const scopedPendingItems = useMemo(
    () => scopedItems.filter((item) => item.status === 'pending'),
    [scopedItems]
  );

  const pendingCount = scopedPendingItems.length;

  const deferredSearch = useDeferredValue(filters.search);

  const filteredItems = useMemo(
    () => filterAndSortReviewItems(items, studyScope, filters, deferredSearch),
    [items, studyScope, filters, deferredSearch]
  );

  const groupedItems = useMemo(
    () => groupReviewItems(filteredItems, filters.groupBy),
    [filteredItems, filters.groupBy]
  );

  const activeFilterCount = useMemo(
    () => countActiveFilters(filters, studyScope),
    [filters, studyScope]
  );

  // Keep selectedItemId valid within filteredItems on desktop
  useEffect(() => {
    if (filteredItems.length === 0) {
      setSelectedItemId(null);
      return;
    }
    if (!selectedItemId || !filteredItems.some((item) => item.id === selectedItemId)) {
      setSelectedItemId(filteredItems[0].id);
    }
  }, [filteredItems, selectedItemId]);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedItemId) ?? null,
    [items, selectedItemId]
  );

  const updateFilters = useCallback((partial: Partial<QueueFilters>) => {
    setFilters((prev) => ({ ...prev, ...partial }));
  }, []);

  const clearAllFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setStudyScope('ALL');
  }, []);

  const toggleCheckedId = useCallback((id: string) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const toggleSelectAllVisible = useCallback(() => {
    const visibleIds = filteredItems.filter((i) => i.status === 'pending').map((i) => i.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => checkedIds.includes(id));
    if (allSelected) {
      setCheckedIds([]);
    } else {
      setCheckedIds(visibleIds);
    }
  }, [filteredItems, checkedIds]);

  const clearCheckedIds = useCallback(() => setCheckedIds([]), []);

  const triggerSync = useCallback(async () => {
    setIsSyncing(true);
    try {
      await oversightApi.syncWithEtmf({ latencyMs: 420 });
      if (systemMode === 'sync_error' || systemMode === 'queue_error') {
        setSystemMode('normal');
      }
      setLastSyncedLabel('Last synced just now');
      setAriaLiveMessage('Synced with eTMF. All 4 studies up to date.');
    } catch {
      setSystemMode('sync_error');
      setAriaLiveMessage('Sync with eTMF failed. Showing cached data.');
    } finally {
      setIsSyncing(false);
    }
  }, [systemMode]);

  const advanceSelectionAfterMutate = useCallback(
    (mutatedIds: string[]) => {
      const remaining = filteredItems.filter((i) => !mutatedIds.includes(i.id) && i.status === 'pending');
      setSelectedItemId(remaining[0]?.id ?? null);
    },
    [filteredItems]
  );

  const approveItem = useCallback(
    (itemId: string) => {
      if (systemMode === 'sync_error') {
        pushToast({ variant: 'error', message: 'Read-only mode active until eTMF sync recovers.' });
        return;
      }

      const execute = () => {
        if (simulateNextSaveFailure) {
          setSimulateNextSaveFailure(false);
          pendingRetryRef.current = () => {
            setSimulateNextSaveFailure(false);
            approveItem(itemId);
          };
          pushToast({
            variant: 'error',
            message: "Couldn't save the decision. Nothing was changed.",
            actionLabel: 'Retry',
          });
          return;
        }

        const target = items.find((i) => i.id === itemId);
        if (!target || target.status !== 'pending') return;

        undoSnapshotsRef.current.set(itemId, { items, activityFeed });

        const auditEntry: AuditEvent = {
          id: `aud-${Date.now()}`,
          actor: 'Dana Mercer (ClinOps Lead)',
          action: `Approved AI classification (${target.proposedClassification})`,
          timestampUtc: nowUtcFormatted(),
          outcome: `Outcome: Filed to eTMF ${target.tmfZonePath}.`,
          tone: 'success',
        };

        setItems((prev) =>
          prev.map((item) =>
            item.id === itemId
              ? {
                  ...item,
                  status: 'approved',
                  auditTimeline: [...item.auditTimeline, auditEntry],
                }
              : item
          )
        );

        setActivityFeed((prev) => [
          {
            id: `act-${Date.now()}`,
            teammateId: target.teammateId,
            studyId: target.studyId,
            icon: 'task_alt',
            tone: 'success',
            message: `ClinOps approved ${target.fileName} in ${target.studyId} (${target.tmfCode}).`,
            highlightMono: target.fileName,
            timestampUtc: nowShortUtc(),
          },
          ...prev,
        ]);

        setCheckedIds((prev) => prev.filter((id) => id !== itemId));
        advanceSelectionAfterMutate([itemId]);
        setAriaLiveMessage(`Approved ${target.title}. Moved to next item.`);
        pushToast({
          variant: 'undo',
          message: `Approved ${target.id}. Next item selected.`,
          itemId: target.id,
          actionLabel: 'Undo',
          countdownSeconds: 8,
        });
      };

      execute();
    },
    [systemMode, simulateNextSaveFailure, items, activityFeed, advanceSelectionAfterMutate, pushToast]
  );

  const approveSelectedBulk = useCallback(() => {
    const eligibility = isBulkApproveEligible(items, checkedIds, systemMode === 'sync_error');
    if (!eligibility.eligible) return;
    const selectedTargets = items.filter((i) => checkedIds.includes(i.id) && i.status === 'pending');

    const batchKey = `bulk-${Date.now()}`;
    undoSnapshotsRef.current.set(batchKey, { items, activityFeed });
    const ts = nowUtcFormatted();

    setItems((prev) =>
      prev.map((item) =>
        checkedIds.includes(item.id)
          ? {
              ...item,
              status: 'approved',
              auditTimeline: [
                ...item.auditTimeline,
                {
                  id: `aud-${Date.now()}-${item.id}`,
                  actor: 'Dana Mercer (ClinOps Lead)',
                  action: `Bulk approved high-confidence call (${item.confidenceScore}%)`,
                  timestampUtc: ts,
                  outcome: `Outcome: Filed to eTMF ${item.tmfZonePath}.`,
                  tone: 'success',
                },
              ],
            }
          : item
      )
    );

    advanceSelectionAfterMutate(checkedIds);
    setCheckedIds([]);
    setAriaLiveMessage(`Bulk approved ${selectedTargets.length} high-confidence items.`);
    pushToast({
      variant: 'undo',
      message: `Approved ${selectedTargets.length} items.`,
      itemId: batchKey,
      actionLabel: 'Undo',
      countdownSeconds: 8,
    });
  }, [systemMode, items, activityFeed, checkedIds, advanceSelectionAfterMutate, pushToast]);

  const undoApprove = useCallback(
    (snapshotKey: string) => {
      const snapshot = undoSnapshotsRef.current.get(snapshotKey);
      if (!snapshot) return;
      setItems(snapshot.items);
      setActivityFeed(snapshot.activityFeed);
      undoSnapshotsRef.current.delete(snapshotKey);
      if (!snapshotKey.startsWith('bulk-')) {
        setSelectedItemId(snapshotKey);
      }
      setToasts((prev) => prev.filter((t) => t.itemId !== snapshotKey));
      setAriaLiveMessage('Approval undone. Item restored to Review Queue.');
    },
    []
  );

  const retryFailedSave = useCallback(() => {
    setToasts((prev) => prev.filter((t) => t.variant !== 'error'));
    if (pendingRetryRef.current) {
      const fn = pendingRetryRef.current;
      pendingRetryRef.current = null;
      fn();
    }
  }, []);

  const correctItem = useCallback(
    (
      itemId: string,
      classificationCode: string,
      classificationName: string,
      tmfZonePath: string,
      reason: string,
      improveForStudy: boolean
    ) => {
      if (systemMode === 'sync_error') return;
      const target = items.find((i) => i.id === itemId);
      if (!target) return;

      const auditEntry: AuditEvent = {
        id: `aud-${Date.now()}`,
        actor: 'Dana Mercer (ClinOps Lead)',
        action: `Corrected classification to ${classificationCode} · ${classificationName}`,
        timestampUtc: nowUtcFormatted(),
        outcome: `Reason for change (verbatim): "${reason.trim()}"`,
        tone: 'primary',
      };

      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId
            ? {
                ...item,
                status: 'corrected',
                proposedClassification: classificationName,
                tmfCode: classificationCode,
                tmfZonePath,
                improvedForStudy: improveForStudy,
                auditTimeline: [...item.auditTimeline, auditEntry],
              }
            : item
        )
      );

      setActivityFeed((prev) => [
        {
          id: `act-${Date.now()}`,
          teammateId: target.teammateId,
          studyId: target.studyId,
          icon: 'task_alt',
          tone: 'success',
          message: `ClinOps corrected ${target.fileName} to ${classificationCode} in ${target.studyId}.`,
          highlightMono: target.fileName,
          timestampUtc: nowShortUtc(),
        },
        ...prev,
      ]);

      setCorrectModalOpen(false);
      advanceSelectionAfterMutate([itemId]);
      setAriaLiveMessage(`Saved correction for ${target.fileName}.`);
      pushToast({
        variant: 'success',
        message: `Correction saved & logged to 21 CFR Part 11 trail (${target.id}).`,
      });
    },
    [systemMode, items, advanceSelectionAfterMutate, pushToast]
  );

  const reassignItem = useCallback(
    (itemId: string, assignee: string, handoffNote: string) => {
      if (systemMode === 'sync_error') return;
      const target = items.find((i) => i.id === itemId);
      if (!target) return;

      const auditEntry: AuditEvent = {
        id: `aud-${Date.now()}`,
        actor: 'Dana Mercer (ClinOps Lead)',
        action: `Reassigned to ${assignee}`,
        timestampUtc: nowUtcFormatted(),
        outcome: handoffNote.trim()
          ? `Handoff note: "${handoffNote.trim()}"`
          : 'Outcome: Routed for specialist review.',
        tone: 'info',
      };

      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId
            ? {
                ...item,
                status: 'reassigned',
                assignedTo: assignee,
                auditTimeline: [...item.auditTimeline, auditEntry],
              }
            : item
        )
      );

      setReassignModalOpen(false);
      advanceSelectionAfterMutate([itemId]);
      setAriaLiveMessage(`Reassigned ${target.id} to ${assignee}.`);
      pushToast({
        variant: 'info',
        message: `Reassigned ${target.id} to ${assignee}.`,
      });
    },
    [systemMode, items, advanceSelectionAfterMutate, pushToast]
  );

  const escalateToQa = useCallback(
    (itemId: string) => {
      if (systemMode === 'sync_error') return;
      const target = items.find((i) => i.id === itemId);
      if (!target) return;

      const auditEntry: AuditEvent = {
        id: `aud-${Date.now()}`,
        actor: 'Dana Mercer (ClinOps Lead)',
        action: 'Escalated item to QA (Priya N.)',
        timestampUtc: nowUtcFormatted(),
        outcome: 'Outcome: Flagged for QA inspection & compliance check.',
        tone: 'warning',
      };

      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId
            ? {
                ...item,
                status: 'escalated',
                assignedTo: 'QA – Priya N. (Quality Assurance)',
                auditTimeline: [...item.auditTimeline, auditEntry],
              }
            : item
        )
      );

      advanceSelectionAfterMutate([itemId]);
      pushToast({
        variant: 'info',
        message: `Escalated ${target.id} to QA – Priya N.`,
      });
    },
    [systemMode, items, advanceSelectionAfterMutate, pushToast]
  );

  const sendSiteFollowUp = useCallback(
    (itemId: string, message: string, escalate = false) => {
      if (systemMode === 'sync_error') return;
      const target = items.find((i) => i.id === itemId);
      if (!target) return;

      const msgEntry = {
        id: `msg-${Date.now()}`,
        sender: escalate ? 'Dana Mercer · Escalation' : 'Dana Mercer (ClinOps Lead)',
        isAi: false,
        timestampUtc: `${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} ${nowShortUtc()}`,
        body: message,
      };

      const auditEntry: AuditEvent = {
        id: `aud-${Date.now()}`,
        actor: 'Dana Mercer (ClinOps Lead)',
        action: escalate ? 'Escalated stuck site thread' : 'Sent direct site follow-up',
        timestampUtc: nowUtcFormatted(),
        outcome: `Message: "${message}"`,
        tone: escalate ? 'error' : 'info',
      };

      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId
            ? {
                ...item,
                correspondence: [...item.correspondence, msgEntry],
                nextReminderLabel: escalate ? 'Escalated to CRA Lead' : 'Follow-up sent just now',
                auditTimeline: [...item.auditTimeline, auditEntry],
              }
            : item
        )
      );

      pushToast({
        variant: escalate ? 'info' : 'success',
        message: escalate ? `Escalated site correspondence for ${target.siteShortLabel}.` : `Follow-up sent to ${target.siteShortLabel}.`,
      });
    },
    [systemMode, items, pushToast]
  );

  const navigateToQueueWithFilter = useCallback(
    (opts?: { teammateTab?: 'all' | TeammateId; reason?: 'all' | EscalationReasonKey }) => {
      setFilters({
        ...DEFAULT_FILTERS,
        teammateTab: opts?.teammateTab ?? 'all',
        reason: opts?.reason ?? 'all',
      });
      setActiveView('queue');
    },
    []
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setItems(INITIAL_REVIEW_ITEMS);
    setActivityFeed(INITIAL_ACTIVITY_FEED);
    setStudyScope('ALL');
    setDateRange('30d');
    setFilters(DEFAULT_FILTERS);
    setCheckedIds([]);
    setSelectedItemId(INITIAL_REVIEW_ITEMS[0].id);
    setSystemMode('normal');
    setLastSyncedLabel('Last synced 2 min ago');
    pushToast({ variant: 'info', message: 'Demo workspace restored to initial 12-item state.' });
  }, [pushToast]);

  const sessionAuditEvents = useMemo(() => {
    const events: (AuditEvent & { itemId: string; fileName: string })[] = [];
    for (const item of items) {
      for (const ev of item.auditTimeline) {
        events.push({ ...ev, itemId: item.id, fileName: item.fileName });
      }
    }
    return events.sort((a, b) => b.timestampUtc.localeCompare(a.timestampUtc));
  }, [items]);

  // Global keyboard shortcuts inside Review Queue
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        setCorrectModalOpen(false);
        setReassignModalOpen(false);
        setShortcutsModalOpen(false);
        setAuditModalOpen(false);
        return;
      }

      if (isInput || correctModalOpen || reassignModalOpen || shortcutsModalOpen || auditModalOpen) return;

      if (e.key === '?') {
        e.preventDefault();
        setShortcutsModalOpen(true);
        return;
      }

      if (activeView !== 'queue' || filteredItems.length === 0) return;

      const currentIndex = filteredItems.findIndex((i) => i.id === selectedItemId);

      if (e.key.toLowerCase() === 'j') {
        e.preventDefault();
        const nextIdx = currentIndex < filteredItems.length - 1 ? currentIndex + 1 : 0;
        setSelectedItemId(filteredItems[nextIdx].id);
      } else if (e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const prevIdx = currentIndex > 0 ? currentIndex - 1 : filteredItems.length - 1;
        setSelectedItemId(filteredItems[prevIdx].id);
      } else if (e.key.toLowerCase() === 'a' && selectedItem && selectedItem.status === 'pending') {
        e.preventDefault();
        approveItem(selectedItem.id);
      } else if (e.key.toLowerCase() === 'c' && selectedItem && selectedItem.status === 'pending') {
        e.preventDefault();
        setCorrectModalOpen(true);
      } else if (e.key.toLowerCase() === 'r' && selectedItem && selectedItem.status === 'pending') {
        e.preventDefault();
        setReassignModalOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeView,
    filteredItems,
    selectedItemId,
    selectedItem,
    correctModalOpen,
    reassignModalOpen,
    shortcutsModalOpen,
    auditModalOpen,
    approveItem,
  ]);

  const value: OversightContextValue = {
    activeView,
    setActiveView,
    studyScope,
    setStudyScope,
    dateRange,
    setDateRange,
    items,
    filteredItems,
    groupedItems,
    pendingCount,
    scopedPendingItems,
    selectedItemId,
    setSelectedItemId,
    selectedItem,
    checkedIds,
    toggleCheckedId,
    toggleSelectAllVisible,
    clearCheckedIds,
    filters,
    updateFilters,
    clearAllFilters,
    activeFilterCount,
    systemMode,
    setSystemMode,
    lastSyncedLabel,
    isSyncing,
    triggerSync,
    activityFeed,
    toasts,
    dismissToast,
    ariaLiveMessage,
    correctModalOpen,
    setCorrectModalOpen,
    reassignModalOpen,
    setReassignModalOpen,
    shortcutsModalOpen,
    setShortcutsModalOpen,
    auditModalOpen,
    setAuditModalOpen,
    simulateNextSaveFailure,
    setSimulateNextSaveFailure,
    approveItem,
    approveSelectedBulk,
    undoApprove,
    retryFailedSave,
    correctItem,
    reassignItem,
    escalateToQa,
    sendSiteFollowUp,
    navigateToQueueWithFilter,
    resetDemoData,
    sessionAuditEvents,
  };

  return <OversightContext.Provider value={value}>{children}</OversightContext.Provider>;
}

export function useOversight() {
  const ctx = useContext(OversightContext);
  if (!ctx) throw new Error('useOversight must be used inside OversightProvider');
  return ctx;
}

export { STUDIES, TEAMMATES };
