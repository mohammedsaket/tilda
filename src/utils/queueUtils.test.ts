import { describe, expect, it } from 'vitest';
import { INITIAL_REVIEW_ITEMS } from '../data/mockOversightData';
import { QueueFilters } from '../types/oversight';
import {
  countActiveFilters,
  filterAndSortReviewItems,
  groupReviewItems,
  isBulkApproveEligible,
  validateCorrectionReason,
} from './queueUtils';

const BASE_FILTERS: QueueFilters = {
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

describe('queueUtils', () => {
  it('filters by study scope and search query across filename, site, and ID', () => {
    const byStudy = filterAndSortReviewItems(INITIAL_REVIEW_ITEMS, 'ONC-301', BASE_FILTERS);
    expect(byStudy.length).toBeGreaterThan(0);
    expect(byStudy.every((item) => item.studyId === 'ONC-301')).toBe(true);

    const bySearch = filterAndSortReviewItems(
      INITIAL_REVIEW_ITEMS,
      'ALL',
      { ...BASE_FILTERS, search: 'Charité' },
      'Charité'
    );
    expect(bySearch.length).toBe(2);
    expect(bySearch.every((item) => item.siteLabel.includes('Charité'))).toBe(true);
  });

  it('sorts by confidence ascending and oldest first accurately', () => {
    const byConfidence = filterAndSortReviewItems(INITIAL_REVIEW_ITEMS, 'ALL', {
      ...BASE_FILTERS,
      sortBy: 'confidence_asc',
    });
    for (let i = 1; i < byConfidence.length; i++) {
      expect(byConfidence[i].confidenceScore).toBeGreaterThanOrEqual(
        byConfidence[i - 1].confidenceScore
      );
    }

    const byOldest = filterAndSortReviewItems(INITIAL_REVIEW_ITEMS, 'ALL', {
      ...BASE_FILTERS,
      sortBy: 'oldest',
    });
    expect(byOldest[0].waitingHours).toBe(102);
  });

  it('groups items cleanly by confidence tier in severity order (Low -> Med -> High)', () => {
    const groups = groupReviewItems(INITIAL_REVIEW_ITEMS, 'confidence');
    expect(groups.map((g) => g.groupKey)).toEqual(['low', 'med', 'high']);
    const totalCount = groups.reduce((acc, g) => acc + g.items.length, 0);
    expect(totalCount).toBe(INITIAL_REVIEW_ITEMS.length);
  });

  it('enforces the ≥90% High-confidence guardrail for bulk approval', () => {
    const highItems = INITIAL_REVIEW_ITEMS.filter((i) => i.confidenceScore >= 90).map((i) => i.id);
    const lowItem = INITIAL_REVIEW_ITEMS.find((i) => i.confidenceScore < 90)!;

    expect(isBulkApproveEligible(INITIAL_REVIEW_ITEMS, highItems, false).eligible).toBe(true);
    expect(
      isBulkApproveEligible(INITIAL_REVIEW_ITEMS, [...highItems, lowItem.id], false).eligible
    ).toBe(false);
    expect(isBulkApproveEligible(INITIAL_REVIEW_ITEMS, highItems, true).eligible).toBe(false);
  });

  it('enforces 21 CFR Part 11 minimum 15-character reason validation', () => {
    const tooShort = validateCorrectionReason('Draft');
    expect(tooShort.valid).toBe(false);
    expect(tooShort.trimmedLength).toBe(5);
    expect(tooShort.errorMessage).toContain('5 / 15');

    const valid = validateCorrectionReason('Unsigned page 4 requires draft classification.');
    expect(valid.valid).toBe(true);
    expect(valid.errorMessage).toBeNull();
  });

  it('counts active filters including study scope', () => {
    expect(countActiveFilters(BASE_FILTERS, 'ALL')).toBe(0);
    expect(
      countActiveFilters({ ...BASE_FILTERS, confidence: 'low', search: 'MVR' }, 'ONC-301')
    ).toBe(3);
  });
});
