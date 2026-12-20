import { Trash2, X } from 'lucide-react';
import type { SentHistoryEntry } from '../types/pdf';
import { formatRelativeTime, methodLabel } from '../lib/history';
import { formatBytes } from '../lib/pdfEngine';

interface HistoryDrawerProps {
  entries: SentHistoryEntry[];
  onClose: () => void;
  onClearHistory: () => void;
}

export function HistoryDrawer({ entries, onClose, onClearHistory }: HistoryDrawerProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sent and extracted history"
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white h-full border-l border-line shadow-xl flex flex-col">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-ink">Sent History</h2>
            <p className="text-xs text-ink-muted">Saved locally in this browser</p>
          </div>
          <div className="flex items-center gap-1">
            {entries.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sent history"
              className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-subtle"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto slim-scroll">
          {entries.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-ink">No pages sent yet</p>
              <p className="mt-1.5 text-xs text-ink-muted leading-relaxed">
                Whenever you share, download, email, or print a single page from a PDF, a lightweight log appears here so you can track which pages you already sent.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {entries.map((entry) => (
                <li key={entry.id} className="px-6 py-4 hover:bg-canvas transition-colors">
                  <p className="text-sm font-medium text-ink font-mono truncate" title={entry.outputFilename}>
                    {entry.outputFilename}
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary truncate">
                    From {entry.sourceName} · Page {entry.pagesLabel}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted tabular-nums">
                    {methodLabel(entry.method)} · {formatBytes(entry.sizeBytes)} ·{' '}
                    {formatRelativeTime(entry.timestamp)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
