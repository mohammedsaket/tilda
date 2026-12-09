import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { REASSIGN_OPTIONS } from '../data/mockOversightData';
import { useOversight } from '../context/OversightContext';

export function ReassignModal() {
  const {
    reassignModalOpen,
    setReassignModalOpen,
    selectedItem,
    reassignItem,
  } = useOversight();

  const [assignee, setAssignee] = useState(REASSIGN_OPTIONS[0]);
  const [handoffNote, setHandoffNote] = useState('');

  useEffect(() => {
    if (reassignModalOpen) {
      setAssignee(REASSIGN_OPTIONS[0]);
      setHandoffNote('');
    }
  }, [reassignModalOpen]);

  if (!reassignModalOpen || !selectedItem) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    reassignItem(selectedItem.id, assignee, handoffNote);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reassign-modal-title"
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-gutter-md"
      onClick={() => setReassignModalOpen(false)}
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-hidden shadow-xl"
      >
        <form onSubmit={handleSubmit}>
          <header className="px-gutter-lg py-gutter-md border-b border-light-surface-variant flex items-start justify-between gap-gutter-md bg-light-surface-container-low">
            <div className="flex flex-col gap-gutter-xs">
              <span className="text-label-sm text-light-primary block">Reassign… Modal</span>
              <h2 id="reassign-modal-title" className="text-title-md text-light-on-surface">
                Reassign {selectedItem.id}
              </h2>
            </div>
            <button
              type="button"
              aria-label="Close modal"
              onClick={() => setReassignModalOpen(false)}
              className="p-gutter-sm rounded text-light-on-surface-variant hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </header>

          <div className="p-gutter-lg flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-sm">
              <span className="text-label-md text-light-on-surface">Assign to</span>
              <select
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              >
                {REASSIGN_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-gutter-sm">
              <span className="text-label-md text-light-on-surface">Handoff note (optional)</span>
              <input
                type="text"
                value={handoffNote}
                onChange={(e) => setHandoffNote(e.target.value)}
                placeholder="e.g., Please confirm whether unsigned draft should be held"
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </label>
          </div>

          <footer className="px-gutter-lg py-gutter-md bg-light-surface-container-low border-t border-light-surface-variant flex items-center justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setReassignModalOpen(false)}
              className="px-gutter-md py-gutter-sm min-h-[40px] rounded border border-light-outline-variant bg-light-surface-container-lowest text-label-md text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-md py-gutter-sm min-h-[40px] rounded bg-light-primary text-label-md text-light-on-primary hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              Reassign
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
