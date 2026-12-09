import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useOversight } from '../context/OversightContext';

export function ToastContainer() {
  const { toasts, dismissToast, undoApprove, retryFailedSave } = useOversight();

  // Auto-dismiss non-undo, non-error toasts after 4.5s
  useEffect(() => {
    const timers: number[] = [];
    for (const toast of toasts) {
      if (toast.variant === 'info' || toast.variant === 'success') {
        timers.push(
          window.setTimeout(() => {
            dismissToast(toast.id);
          }, 4500)
        );
      }
    }
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [toasts, dismissToast]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-16 md:bottom-6 right-4 md:right-6 z-50 flex flex-col gap-2 max-w-md w-[calc(100vw-32px)] md:w-auto">
      {toasts.map((toast) => {
        if (toast.variant === 'error') {
          return (
            <div
              key={toast.id}
              role="alert"
              className="bg-light-error-container text-light-on-error-container border border-light-error px-gutter-md py-gutter-sm min-h-[48px] rounded-lg shadow-lg flex items-center justify-between gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-sm">
                <AlertCircle className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                <span className="text-body-md">{toast.message}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {toast.actionLabel && (
                  <button
                    type="button"
                    onClick={retryFailedSave}
                    className="text-label-md font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-error rounded px-1"
                  >
                    {toast.actionLabel}
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={() => dismissToast(toast.id)}
                  className="p-1 rounded hover:bg-black/5"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        }

        if (toast.variant === 'undo') {
          return (
            <div
              key={toast.id}
              role="status"
              className="bg-light-inverse-surface text-light-inverse-on-surface px-gutter-md py-gutter-sm min-h-[48px] rounded-lg shadow-lg flex items-center justify-between gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-sm">
                <CheckCircle2 className="w-[18px] h-[18px] text-dark-primary shrink-0" aria-hidden="true" />
                <span className="text-body-md">{toast.message}</span>
              </div>
              <button
                type="button"
                onClick={() => toast.itemId && undoApprove(toast.itemId)}
                className="text-label-md font-semibold text-dark-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-primary rounded px-gutter-sm whitespace-nowrap shrink-0 tabular-nums"
              >
                Undo ({toast.countdownSeconds ?? 8}s)
              </button>
            </div>
          );
        }

        return (
          <div
            key={toast.id}
            role="status"
            className="bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant px-gutter-md py-gutter-sm min-h-[48px] rounded-lg shadow-lg flex items-center justify-between gap-gutter-md"
          >
            <div className="flex items-center gap-gutter-sm">
              {toast.variant === 'success' ? (
                <CheckCircle2 className="w-[18px] h-[18px] text-success shrink-0" aria-hidden="true" />
              ) : (
                <Info className="w-[18px] h-[18px] text-info shrink-0" aria-hidden="true" />
              )}
              <span className="text-body-md">{toast.message}</span>
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
              className="p-1 rounded text-light-on-surface-variant hover:bg-light-surface-container-low"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
