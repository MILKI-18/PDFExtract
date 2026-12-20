import { Check, Download, Send, X } from 'lucide-react';
import type { UploadedPdf } from '../types/pdf';
import { defaultSinglePageFilename } from '../lib/pdfEngine';

interface BatchQueueModalProps {
  doc: UploadedPdf;
  pages: number[];
  thumbnails: Record<number, string>;
  completedPages: number[];
  canNativeShare: boolean;
  isBusy: boolean;
  onClose: () => void;
  onSendSinglePage: (pageNumber: number) => Promise<void>;
  onDownloadSinglePage: (pageNumber: number) => Promise<void>;
}

export function BatchQueueModal({
  doc,
  pages,
  thumbnails,
  completedPages,
  canNativeShare,
  isBusy,
  onClose,
  onSendSinglePage,
  onDownloadSinglePage,
}: BatchQueueModalProps) {
  const completedSet = new Set(completedPages);
  const doneCount = pages.filter((p) => completedSet.has(p)).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Send selected pages individually"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[85vh] bg-white rounded-xl border border-line shadow-xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-ink">Send pages one by one</h2>
            <p className="mt-0.5 text-xs text-ink-muted font-mono tabular-nums">
              {doneCount} of {pages.length} sent or downloaded
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close queue"
            className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-subtle"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <ul className="flex-1 overflow-y-auto slim-scroll divide-y divide-line">
          {pages.map((pageNum) => {
            const filename = doc.customNames[pageNum] ?? defaultSinglePageFilename(doc.name, pageNum);
            const isDone = completedSet.has(pageNum);
            const thumb = thumbnails[pageNum];

            return (
              <li
                key={pageNum}
                className="px-6 py-3.5 flex items-center gap-4 hover:bg-canvas transition-colors"
              >
                <div className="w-11 h-14 rounded bg-white border border-line overflow-hidden shrink-0 flex items-center justify-center">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={`Page ${pageNum}`}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="font-mono text-xs text-ink-muted tabular-nums">{pageNum}</span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-ink tabular-nums">
                      Page {pageNum}
                    </span>
                    {isDone && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Done
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs font-mono text-ink-muted truncate" title={filename}>
                    {filename}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {canNativeShare && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onSendSinglePage(pageNum)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-accent rounded-lg hover:bg-accent-hover transition-colors disabled:opacity-50 whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Send</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onDownloadSinglePage(pageNum)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap ${
                      canNativeShare
                        ? 'text-ink bg-white border border-line-strong hover:bg-subtle'
                        : 'text-white bg-accent hover:bg-accent-hover'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>PDF</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="px-6 py-3.5 bg-canvas border-t border-line flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-ink bg-white border border-line-strong rounded-lg hover:bg-subtle transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
