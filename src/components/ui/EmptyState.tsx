import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  variant?: 'surface' | 'primary';
  actions?: React.ReactNode;
}

export function EmptyState({
  icon,
  title,
  description,
  variant = 'surface',
  actions,
}: EmptyStateProps) {
  const isPrimary = variant === 'primary';

  return (
    <div
      className={`rounded-lg p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-md ${
        isPrimary
          ? 'bg-light-primary text-light-on-primary shadow-sm'
          : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface'
      }`}
    >
      <div className="flex items-center justify-center">{icon}</div>
      <div className="flex flex-col gap-gutter-xs items-center max-w-md">
        <h3
          className={
            isPrimary
              ? 'font-editorial text-headline-lg text-light-on-primary'
              : 'text-title-md text-light-on-surface'
          }
        >
          {title}
        </h3>
        <p
          className={`text-body-md ${
            isPrimary ? 'text-light-on-primary-container' : 'text-light-on-surface-variant'
          }`}
        >
          {description}
        </p>
      </div>
      {actions && <div className="flex flex-wrap items-center justify-center gap-gutter-sm">{actions}</div>}
    </div>
  );
}
