import { INITIAL_ACTIVITY_FEED, INITIAL_REVIEW_ITEMS } from '../data/mockOversightData';
import { ActivityFeedItem, ReviewItem } from '../types/oversight';

export interface SyncResponse {
  syncedAtUtc: string;
  items: ReviewItem[];
  activityFeed: ActivityFeedItem[];
}

export class OversightApiError extends Error {
  public readonly code: 'SYNC_TIMEOUT' | 'SAVE_FAILED' | 'READ_ONLY';

  constructor(message: string, code: 'SYNC_TIMEOUT' | 'SAVE_FAILED' | 'READ_ONLY') {
    super(message);
    this.name = 'OversightApiError';
    this.code = code;
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/**
 * Simulated asynchronous eTMF / Oversight API client.
 * Models network latency, transient save failures, and sync recovery
 * cleanly separated from React components.
 */
export const oversightApi = {
  async fetchInitialSnapshot(latencyMs = 280): Promise<SyncResponse> {
    if (latencyMs > 0) {
      await delay(latencyMs);
    }
    return {
      syncedAtUtc: new Date().toISOString(),
      items: INITIAL_REVIEW_ITEMS,
      activityFeed: INITIAL_ACTIVITY_FEED,
    };
  },

  async syncWithEtmf(options?: { latencyMs?: number; shouldFail?: boolean }): Promise<{ syncedAtUtc: string }> {
    const latencyMs = options?.latencyMs ?? 450;
    if (latencyMs > 0) {
      await delay(latencyMs);
    }
    if (options?.shouldFail) {
      throw new OversightApiError(
        "Couldn't sync with the eTMF. Showing cached data from 14 minutes ago.",
        'SYNC_TIMEOUT'
      );
    }
    return { syncedAtUtc: new Date().toISOString() };
  },

  async persistDecision(options?: { latencyMs?: number; shouldFail?: boolean }): Promise<{ ok: true }> {
    const latencyMs = options?.latencyMs ?? 120;
    if (latencyMs > 0) {
      await delay(latencyMs);
    }
    if (options?.shouldFail) {
      throw new OversightApiError(
        "Couldn't save the decision. Nothing was changed.",
        'SAVE_FAILED'
      );
    }
    return { ok: true };
  },
};
