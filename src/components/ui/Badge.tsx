import React from 'react';
import { AlertCircle, CheckCircle2, HelpCircle } from 'lucide-react';
import { ConfidenceTier, ReviewStatus } from '../../types/oversight';

export type BadgeTone = 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info' | 'neutral';

interface BadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  primary: 'bg-light-primary-tint text-light-on-primary-tint border-light-primary/20',
  secondary: 'bg-light-secondary-container text-light-on-secondary-container border-light-outline-variant',
  success: 'bg-success-container text-on-success-container border-transparent',
  warning: 'bg-warning-container text-on-warning-container border-transparent',
  error: 'bg-light-error-container text-light-on-error-container border-transparent',
  info: 'bg-info-container text-on-info-container border-transparent',
  neutral: 'bg-neutral-container text-on-neutral-container border-transparent',
};

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full border text-label-sm whitespace-nowrap shrink-0 ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function ConfidenceBadge({
  score,
  tier,
  verbose = false,
}: {
  score: number;
  tier: ConfidenceTier;
  verbose?: boolean;
}) {
  if (tier === 'high') {
    return (
      <Badge tone="success" className="tabular-nums">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{verbose ? `${score}% Confidence` : `${score}% High`}</span>
      </Badge>
    );
  }
  if (tier === 'low') {
    return (
      <Badge tone="error" className="tabular-nums">
        <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{verbose ? `${score}% Confidence` : `${score}% Low`}</span>
      </Badge>
    );
  }
  return (
    <Badge tone="warning" className="tabular-nums">
      <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{verbose ? `${score}% Confidence` : `${score}% Med`}</span>
    </Badge>
  );
}

export function ReviewStatusBadge({ status }: { status: ReviewStatus }) {
  if (status === 'pending') {
    return (
      <Badge tone="warning">
        <span className="w-1.5 h-1.5 rounded-full bg-warning" aria-hidden="true" />
        <span>Needs review</span>
      </Badge>
    );
  }

  const labelMap: Record<Exclude<ReviewStatus, 'pending'>, string> = {
    approved: 'Approved',
    corrected: 'Corrected',
    reassigned: 'Reassigned',
    escalated: 'Escalated to QA',
  };

  return (
    <Badge tone="success">
      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{labelMap[status]}</span>
    </Badge>
  );
}
