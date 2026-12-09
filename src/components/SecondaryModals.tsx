import React from 'react';
import { History, Keyboard, X } from 'lucide-react';
import { useOversight } from '../context/OversightContext';

export function ShortcutsModal() {
  const { shortcutsModalOpen, setShortcutsModalOpen } = useOversight();
  if (!shortcutsModalOpen) return null;

  const shortcuts = [
    { keys: ['J', 'K'], description: 'Select next or previous item in Review Queue' },
    { keys: ['A'], description: 'Approve current item classification (with 8s Undo)' },
    { keys: ['C'], description: 'Open Correct… drawer with 21 CFR Part 11 reason' },
    { keys: ['R'], description: 'Open Reassign… modal' },
    { keys: ['Esc'], description: 'Close active drawer or modal' },
    { keys: ['?'], description: 'Open keyboard shortcuts reference' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-gutter-md"
      onClick={() => setShortcutsModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-xl overflow-hidden"
      >
        <header className="px-gutter-lg py-gutter-md border-b border-light-surface-variant bg-light-surface-container-low flex items-center justify-between">
          <div className="flex items-center gap-gutter-sm">
            <Keyboard className="w-5 h-5 text-light-primary" aria-hidden="true" />
            <h2 id="shortcuts-title" className="text-title-md text-light-on-surface">
              Keyboard shortcuts
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close shortcuts"
            onClick={() => setShortcutsModalOpen(false)}
            className="p-gutter-sm rounded text-light-on-surface-variant hover:bg-light-surface-container"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>
        <ul className="divide-y divide-light-surface-variant p-gutter-lg">
          {shortcuts.map((s) => (
            <li key={s.description} className="py-gutter-sm flex items-center justify-between gap-gutter-md">
              <span className="text-body-md text-light-on-surface">{s.description}</span>
              <span className="flex items-center gap-1 shrink-0">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className="px-2 py-0.5 rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm"
                  >
                    {k}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function AuditLogModal() {
  const { auditModalOpen, setAuditModalOpen, sessionAuditEvents } = useOversight();
  if (!auditModalOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-log-title"
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-gutter-md"
      onClick={() => setAuditModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-xl overflow-hidden flex flex-col max-h-[85vh]"
      >
        <header className="px-gutter-lg py-gutter-md border-b border-light-surface-variant bg-light-surface-container-low flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <History className="w-5 h-5 text-light-primary" aria-hidden="true" />
            <div>
              <h2 id="audit-log-title" className="text-title-md text-light-on-surface">
                21 CFR Part 11 Audit Trail Preview
              </h2>
              <p className="text-label-sm text-light-on-surface-variant">
                Full standalone Audit Log view is scheduled next · Live session events shown below
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close audit log"
            onClick={() => setAuditModalOpen(false)}
            className="p-gutter-sm rounded text-light-on-surface-variant hover:bg-light-surface-container"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>

        <div className="overflow-y-auto p-gutter-lg">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th className="px-gutter-sm py-gutter-xs text-label-sm text-light-on-surface-variant">
                  Timestamp (UTC)
                </th>
                <th className="px-gutter-sm py-gutter-xs text-label-sm text-light-on-surface-variant">
                  Item / File
                </th>
                <th className="px-gutter-sm py-gutter-xs text-label-sm text-light-on-surface-variant">
                  Actor &amp; Action
                </th>
                <th className="px-gutter-sm py-gutter-xs text-label-sm text-light-on-surface-variant">
                  Outcome / Reason
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-surface-variant text-body-md">
              {sessionAuditEvents.slice(0, 25).map((ev) => (
                <tr key={ev.id}>
                  <td className="px-gutter-sm py-gutter-xs font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap tabular-nums">
                    {ev.timestampUtc}
                  </td>
                  <td className="px-gutter-sm py-gutter-xs">
                    <span className="font-mono text-mono-sm block">{ev.itemId}</span>
                    <span className="text-label-sm text-light-on-surface-variant">{ev.fileName}</span>
                  </td>
                  <td className="px-gutter-sm py-gutter-xs">
                    <span className="font-medium block">{ev.actor}</span>
                    <span className="text-label-sm text-light-on-surface-variant">{ev.action}</span>
                  </td>
                  <td className="px-gutter-sm py-gutter-xs text-label-sm text-light-on-surface-variant">
                    {ev.outcome}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <footer className="px-gutter-lg py-gutter-md border-t border-light-surface-variant flex justify-end bg-light-surface-container-low">
          <button
            type="button"
            onClick={() => setAuditModalOpen(false)}
            className="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary text-label-md"
          >
            Close
          </button>
        </footer>
      </div>
    </div>
  );
}
