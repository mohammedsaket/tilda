export type StudyId = 'ALL' | 'ONC-301' | 'CARD-210' | 'GENE-105' | 'NEURO-402';

export type TeammateId = 'tmf' | 'sites';

export type ConfidenceTier = 'high' | 'med' | 'low';

export type DateRangeOption = '7d' | '30d' | '90d';

export type ReviewStatus = 'pending' | 'approved' | 'corrected' | 'reassigned' | 'escalated';

export type EscalationReasonKey =
  | 'low_confidence'
  | 'stalled_correction'
  | 'credential_expiring'
  | 'conflicting_versions';

export type SystemMode =
  | 'normal'
  | 'sync_error'
  | 'degraded_teammate'
  | 'queue_error'
  | 'loading';

export interface StudyInfo {
  id: Exclude<StudyId, 'ALL'>;
  name: string;
  phase: string;
  sitesCount: number;
  region: string;
}

export interface TeammateSummary {
  id: string;
  name: string;
  subtitle: string;
  live: boolean;
  teammateKey?: TeammateId;
  acceptanceRate: Record<DateRangeOption, number>;
  trendPoints: number[];
  completed: Record<DateRangeOption, number>;
  inProgress: number;
  escalated: number;
  scheduledLabel?: string;
  description?: string;
}

export interface EvidencePoint {
  type: 'positive' | 'uncertainty';
  text: string;
  highlightToken?: string;
}

export interface CorrespondenceMessage {
  id: string;
  sender: string;
  isAi: boolean;
  timestampUtc: string;
  body: string;
}

export interface AuditEvent {
  id: string;
  actor: string;
  action: string;
  timestampUtc: string;
  outcome: string;
  tone: 'primary' | 'info' | 'neutral' | 'success' | 'warning' | 'error';
}

export interface ReviewItem {
  id: string; // e.g. REV-2026-4812
  title: string;
  fileName: string;
  studyId: Exclude<StudyId, 'ALL'>;
  siteLabel: string;
  siteShortLabel: string;
  teammateId: TeammateId;
  teammateName: string;
  itemType: string;
  escalationReason: EscalationReasonKey;
  confidenceScore: number;
  confidenceTier: ConfidenceTier;
  status: ReviewStatus;
  assignedTo: string;
  dueLabel?: string;
  dueHoursRemaining?: number;
  waitingLabel: string;
  waitingHours: number;
  proposedClassification: string;
  tmfZonePath: string;
  tmfCode: string;
  alternativeConsidered: string;
  evidence: EvidencePoint[];
  documentPages: number;
  documentSize: string;
  translationBadge?: string;
  excerptOriginal?: string;
  excerptOriginalLabel?: string;
  excerptTranslated: string;
  excerptHighlight: string;
  excerptPageLabel: string;
  correspondence: CorrespondenceMessage[];
  nextReminderLabel: string;
  auditTimeline: AuditEvent[];
  improvedForStudy?: boolean;
}

export interface ActivityFeedItem {
  id: string;
  teammateId: TeammateId;
  studyId: Exclude<StudyId, 'ALL'>;
  icon: 'task_alt' | 'mail' | 'flag' | 'schedule';
  tone: 'success' | 'info' | 'warning';
  message: string;
  highlightMono?: string;
  timestampUtc: string;
}

export interface QueueFilters {
  teammateTab: 'all' | TeammateId;
  search: string;
  site: string;
  itemType: string;
  confidence: 'all' | 'high' | 'med_low' | 'low';
  reason: 'all' | EscalationReasonKey;
  showResolved: boolean;
  sortBy: 'urgency' | 'confidence_asc' | 'oldest' | 'study';
  groupBy: 'none' | 'study' | 'confidence' | 'teammate';
}

export interface ToastNotification {
  id: string;
  variant: 'undo' | 'error' | 'info' | 'success';
  message: string;
  itemId?: string;
  actionLabel?: string;
  countdownSeconds?: number;
}
