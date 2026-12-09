import React from 'react';
import { Bot, ChevronRight, Clock } from 'lucide-react';
import { ReviewItem } from '../types/oversight';
import { ConfidenceBadge } from './ui/Badge';

interface QueueItemRowProps {
  item: ReviewItem;
  isSelected: boolean;
  isChecked: boolean;
  onSelect: (id: string) => void;
  onToggleCheck: (id: string) => void;
}

export const QueueItemRow = React.memo(function QueueItemRow({
  item,
  isSelected,
  isChecked,
  onSelect,
  onToggleCheck,
}: QueueItemRowProps) {
  return (
    <li
      role="option"
      aria-selected={isSelected}
      tabIndex={0}
      onClick={() => onSelect(item.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(item.id);
        }
      }}
      className={`p-gutter-md cursor-pointer flex items-start gap-gutter-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-light-primary ${
        isSelected
          ? 'bg-light-primary-tint border-l-4 border-light-primary'
          : 'bg-light-surface-container-lowest hover:bg-light-surface-container-low'
      }`}
    >
      <input
        type="checkbox"
        checked={isChecked}
        disabled={item.status !== 'pending'}
        aria-label={`Select ${item.title}`}
        onClick={(e) => e.stopPropagation()}
        onChange={() => onToggleCheck(item.id)}
        className="hidden md:block mt-1 rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
      />
      <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="text-title-sm text-light-on-surface truncate">{item.title}</span>
          <div className="flex items-center gap-1.5 shrink-0">
            {item.status !== 'pending' && (
              <span className="px-1.5 py-0.5 rounded bg-success-container text-on-success-container text-label-sm capitalize">
                {item.status}
              </span>
            )}
            <ConfidenceBadge score={item.confidenceScore} tier={item.confidenceTier} />
          </div>
        </div>
        <span className="font-mono text-mono-sm text-light-on-surface-variant truncate">
          {item.fileName}
        </span>
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm text-label-sm text-light-on-surface-variant">
          <span className="inline-flex items-center gap-gutter-xs truncate">
            <Bot
              className={`w-3.5 h-3.5 shrink-0 ${
                item.teammateId === 'tmf' ? 'text-light-primary' : 'text-info'
              }`}
              aria-hidden="true"
            />
            <span className="truncate">
              {item.studyId} · {item.siteLabel}
            </span>
          </span>
          <span
            className={`inline-flex items-center gap-gutter-xs tabular-nums shrink-0 ${
              item.dueHoursRemaining && item.dueHoursRemaining <= 8
                ? 'text-light-error font-medium'
                : item.dueHoursRemaining && item.dueHoursRemaining <= 24
                ? 'text-warning font-medium'
                : ''
            }`}
          >
            {item.dueLabel && <Clock className="w-3.5 h-3.5" aria-hidden="true" />}
            <span>
              {item.dueLabel ? `${item.dueLabel} · ${item.waitingLabel}` : item.waitingLabel}
            </span>
          </span>
        </div>
      </div>
      <ChevronRight
        className="w-5 h-5 text-light-on-surface-variant lg:hidden self-center shrink-0"
        aria-hidden="true"
      />
    </li>
  );
});
