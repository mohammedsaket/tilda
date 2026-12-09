import { QueueFilters, ReviewItem, StudyId } from '../types/oversight';

export type GroupByOption = 'none' | 'study' | 'confidence' | 'teammate';

export interface GroupedReviewItems {
  groupKey: string;
  groupLabel: string;
  items: ReviewItem[];
}

export const MIN_CORRECTION_REASON_LENGTH = 15;
export const BULK_APPROVE_MIN_CONFIDENCE = 90;

/**
 * Pure filtering and sorting pipeline for Review Queue items.
 * Kept framework-agnostic so it can be memoized cleanly and unit-tested directly.
 */
export function filterAndSortReviewItems(
  items: ReviewItem[],
  studyScope: StudyId,
  filters: QueueFilters,
  deferredSearch: string = filters.search
): ReviewItem[] {
  const normalizedQuery = deferredSearch.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (studyScope !== 'ALL' && item.studyId !== studyScope) return false;
    if (!filters.showResolved && item.status !== 'pending') return false;
    if (filters.teammateTab !== 'all' && item.teammateId !== filters.teammateTab) return false;
    if (filters.site !== 'all' && item.siteLabel !== filters.site) return false;
    if (filters.itemType !== 'all' && item.itemType !== filters.itemType) return false;
    if (filters.reason !== 'all' && item.escalationReason !== filters.reason) return false;
    if (filters.confidence === 'high' && item.confidenceScore < BULK_APPROVE_MIN_CONFIDENCE) return false;
    if (filters.confidence === 'med_low' && item.confidenceScore >= BULK_APPROVE_MIN_CONFIDENCE) return false;
    if (filters.confidence === 'low' && item.confidenceTier !== 'low') return false;

    if (normalizedQuery) {
      const searchable = `${item.id} ${item.title} ${item.fileName} ${item.studyId} ${item.siteLabel} ${item.proposedClassification}`.toLowerCase();
      if (!searchable.includes(normalizedQuery)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case 'confidence_asc':
        return a.confidenceScore - b.confidenceScore || b.waitingHours - a.waitingHours;
      case 'oldest':
        return b.waitingHours - a.waitingHours;
      case 'study':
        return a.studyId.localeCompare(b.studyId) || b.waitingHours - a.waitingHours;
      case 'urgency':
      default: {
        const aDue = a.dueHoursRemaining ?? 9999;
        const bDue = b.dueHoursRemaining ?? 9999;
        if (aDue !== bDue) return aDue - bDue;
        return b.waitingHours - a.waitingHours;
      }
    }
  });
}

/**
 * Groups filtered review items by Study, Confidence Tier, or AI Teammate.
 */
export function groupReviewItems(
  items: ReviewItem[],
  groupBy: GroupByOption
): GroupedReviewItems[] {
  if (groupBy === 'none') {
    return [{ groupKey: 'all', groupLabel: 'All items', items }];
  }

  const buckets = new Map<string, { label: string; items: ReviewItem[]; order: number }>();

  for (const item of items) {
    let key: string;
    let label: string;
    let order: number;

    if (groupBy === 'study') {
      key = item.studyId;
      label = item.studyId;
      order = 0;
    } else if (groupBy === 'confidence') {
      key = item.confidenceTier;
      label =
        item.confidenceTier === 'low'
          ? 'Low confidence (<65%)'
          : item.confidenceTier === 'med'
          ? 'Medium confidence (65–89%)'
          : 'High confidence (≥90%)';
      order = item.confidenceTier === 'low' ? 0 : item.confidenceTier === 'med' ? 1 : 2;
    } else {
      key = item.teammateId;
      label = item.teammateName;
      order = item.teammateId === 'tmf' ? 0 : 1;
    }

    const existing = buckets.get(key);
    if (existing) {
      existing.items.push(item);
    } else {
      buckets.set(key, { label, items: [item], order });
    }
  }

  return Array.from(buckets.entries())
    .sort((a, b) => a[1].order - b[1].order || a[1].label.localeCompare(b[1].label))
    .map(([groupKey, data]) => ({
      groupKey,
      groupLabel: data.label,
      items: data.items,
    }));
}

/**
 * Regulated clinical operations guardrail: bulk approval is permitted only when
 * every selected pending item meets the ≥90% High-confidence threshold.
 */
export function isBulkApproveEligible(
  items: ReviewItem[],
  checkedIds: string[],
  isReadOnly: boolean
): { eligible: boolean; reason?: string; count: number } {
  if (isReadOnly) {
    return { eligible: false, reason: 'Read-only until eTMF sync recovers.', count: 0 };
  }
  const selected = items.filter((i) => checkedIds.includes(i.id) && i.status === 'pending');
  if (selected.length === 0) {
    return {
      eligible: false,
      reason: 'Bulk approve is only enabled for High-confidence items (≥90%).',
      count: 0,
    };
  }
  const hasLowerConfidence = selected.some((i) => i.confidenceScore < BULK_APPROVE_MIN_CONFIDENCE);
  if (hasLowerConfidence) {
    return {
      eligible: false,
      reason: 'One or more selected items are below 90% confidence and require individual review.',
      count: selected.length,
    };
  }
  return { eligible: true, count: selected.length };
}

/**
 * 21 CFR Part 11 validation rule for classification overrides.
 */
export function validateCorrectionReason(reason: string): {
  valid: boolean;
  trimmedLength: number;
  errorMessage: string | null;
} {
  const trimmedLength = reason.trim().length;
  if (trimmedLength < MIN_CORRECTION_REASON_LENGTH) {
    return {
      valid: false,
      trimmedLength,
      errorMessage: `Enter at least ${MIN_CORRECTION_REASON_LENGTH} characters explaining why the AI classification was changed (${trimmedLength} / ${MIN_CORRECTION_REASON_LENGTH}).`,
    };
  }
  return { valid: true, trimmedLength, errorMessage: null };
}

export function countActiveFilters(filters: QueueFilters, studyScope: StudyId): number {
  let count = 0;
  if (filters.search.trim()) count++;
  if (filters.site !== 'all') count++;
  if (filters.itemType !== 'all') count++;
  if (filters.confidence !== 'all') count++;
  if (filters.reason !== 'all') count++;
  if (filters.teammateTab !== 'all') count++;
  if (studyScope !== 'ALL') count++;
  return count;
}
