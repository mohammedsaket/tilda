import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { TMF_CLASSIFICATION_GROUPS } from '../data/mockOversightData';
import { useOversight } from '../context/OversightContext';
import { MIN_CORRECTION_REASON_LENGTH, validateCorrectionReason } from '../utils/queueUtils';

export function CorrectDrawer() {
  const {
    correctModalOpen,
    setCorrectModalOpen,
    selectedItem,
    correctItem,
  } = useOversight();

  const [selectedCode, setSelectedCode] = useState('05.04.03');
  const [reason, setReason] = useState('');
  const [improveForStudy, setImproveForStudy] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const selectRef = useRef<HTMLSelectElement | null>(null);

  useEffect(() => {
    if (correctModalOpen && selectedItem) {
      setSelectedCode(selectedItem.tmfCode || '05.04.03');
      setReason('');
      setImproveForStudy(true);
      setSubmitted(false);
      window.setTimeout(() => selectRef.current?.focus(), 0);
    }
  }, [correctModalOpen, selectedItem]);

  if (!correctModalOpen || !selectedItem) return null;

  const validation = validateCorrectionReason(reason);
  const trimmedLen = validation.trimmedLength;
  const isInvalid = submitted && !validation.valid;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!validation.valid) return;

    let foundName = selectedItem.proposedClassification;
    let foundZone = selectedItem.tmfZonePath;
    for (const group of TMF_CLASSIFICATION_GROUPS) {
      const opt = group.options.find((o) => o.code === selectedCode);
      if (opt) {
        foundName = opt.name;
        foundZone = `${group.label} / ${opt.code.replace('-F', '')}`;
        break;
      }
    }

    correctItem(selectedItem.id, selectedCode.replace('-F', ''), foundName, foundZone, reason, improveForStudy);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="correct-drawer-title"
      className="fixed inset-0 z-50 bg-black/40 flex justify-end"
      onClick={() => setCorrectModalOpen(false)}
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg h-full bg-light-surface-container-lowest border-l border-light-outline-variant shadow-xl flex flex-col justify-between overflow-y-auto"
      >
        <form onSubmit={handleSave} className="flex flex-col justify-between h-full">
          <div>
            <header className="px-gutter-lg py-gutter-md border-b border-light-surface-variant flex items-start justify-between gap-gutter-md bg-light-surface-container-low">
              <div className="flex flex-col gap-gutter-xs">
                <span className="text-label-sm text-light-primary block">
                  Correct… Drawer (21 CFR Part 11)
                </span>
                <h2 id="correct-drawer-title" className="text-title-md text-light-on-surface">
                  Correct classification for {selectedItem.fileName}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close drawer"
                onClick={() => setCorrectModalOpen(false)}
                className="p-gutter-sm rounded text-light-on-surface-variant hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </header>

            <div className="p-gutter-lg flex flex-col gap-gutter-lg">
              <label className="flex flex-col gap-gutter-sm">
                <span className="text-label-md text-light-on-surface">
                  Correct TMF classification (grouped by zone)
                </span>
                <select
                  ref={selectRef}
                  value={selectedCode}
                  onChange={(e) => setSelectedCode(e.target.value)}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                >
                  {TMF_CLASSIFICATION_GROUPS.map((group) => (
                    <optgroup key={group.label} label={group.label}>
                      {group.options.map((opt) => (
                        <option key={opt.code} value={opt.code}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-gutter-sm">
                <span className="text-label-md text-light-on-surface">
                  Reason for change (required)
                </span>
                <textarea
                  rows={4}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  aria-invalid={isInvalid}
                  aria-describedby="reason-error reason-hint"
                  placeholder="Explain why the AI classification is being updated (minimum 15 characters)…"
                  className={`w-full rounded border bg-light-surface-container-lowest px-gutter-md py-gutter-sm text-body-md text-light-on-surface focus:outline-none focus:ring-2 ${
                    isInvalid
                      ? 'border-light-error focus:border-light-error focus:ring-light-error/20'
                      : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary/20'
                  }`}
                />
                {isInvalid && validation.errorMessage && (
                  <span
                    id="reason-error"
                    role="alert"
                    className="inline-flex items-center gap-gutter-sm text-label-sm text-light-error"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{validation.errorMessage}</span>
                  </span>
                )}
                <span id="reason-hint" className="text-label-sm text-light-on-surface-variant">
                  Recorded verbatim in the immutable 21 CFR Part 11 audit trail.{' '}
                  {!isInvalid &&
                    trimmedLen > 0 &&
                    trimmedLen < MIN_CORRECTION_REASON_LENGTH &&
                    `(${trimmedLen} / ${MIN_CORRECTION_REASON_LENGTH} characters)`}
                </span>
              </label>

              <label className="flex items-center gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={improveForStudy}
                  onChange={(e) => setImproveForStudy(e.target.checked)}
                  className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                />
                <span className="text-body-md text-light-on-surface">
                  Use this correction to improve future classification for{' '}
                  <span className="font-mono text-mono-sm">{selectedItem.studyId}</span>
                </span>
              </label>
            </div>
          </div>

          <footer className="px-gutter-lg py-gutter-md bg-light-surface-container-low border-t border-light-surface-variant flex items-center justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setCorrectModalOpen(false)}
              className="px-gutter-md py-gutter-sm min-h-[40px] rounded border border-light-outline-variant bg-light-surface-container-lowest text-label-md text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-md py-gutter-sm min-h-[40px] rounded bg-light-primary text-label-md text-light-on-primary hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              Save correction
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
