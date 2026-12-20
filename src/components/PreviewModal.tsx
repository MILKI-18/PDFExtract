import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Printer,
  RotateCw,
  Send,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { UploadedPdf } from '../types/pdf';
import { type PdfJsDocument, renderPageToCanvas } from '../lib/pdfEngine';

interface PreviewModalProps {
  doc: UploadedPdf;
  pdfProxy: PdfJsDocument | null;
  pageNumber: number;
  canNativeShare: boolean;
  isBusy: boolean;
  onClose: () => void;
  onChangePage: (pageNumber: number) => void;
  onRotatePage: (pageNumber: number) => void;
  onSendPage: (pageNumber: number) => void;
  onDownloadPage: (pageNumber: number) => void;
  onPrintPage: (pageNumber: number) => void;
}

export function PreviewModal({
  doc,
  pdfProxy,
  pageNumber,
  canNativeShare,
  isBusy,
  onClose,
  onChangePage,
  onRotatePage,
  onSendPage,
  onDownloadPage,
  onPrintPage,
}: PreviewModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const extraRotation = doc.rotations[pageNumber] ?? 0;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && pageNumber > 1) onChangePage(pageNumber - 1);
      if (e.key === 'ArrowRight' && pageNumber < doc.pageCount) onChangePage(pageNumber + 1);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, onChangePage, pageNumber, doc.pageCount]);

  useEffect(() => {
    if (!pdfProxy || !canvasRef.current) return;
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;
    const baseWidth = Math.min(720, Math.max(320, window.innerWidth - 96));

    renderPageToCanvas(pdfProxy, pageNumber, canvasRef.current, baseWidth * zoom, extraRotation)
      .then((task) => {
        if (cancelled) {
          task.cancel();
          return;
        }
        renderTask = task;
        return task.promise;
      })
      .catch(() => {
        // Ignore cancelled renders
      });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfProxy, pageNumber, zoom, extraRotation]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Full preview of page ${pageNumber}`}
      className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex flex-col"
    >
      {/* Modal Toolbar */}
      <div className="bg-white border-b border-line px-4 sm:px-6 h-14 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-semibold text-ink tabular-nums whitespace-nowrap">
            Page {pageNumber} of {doc.pageCount}
          </span>
          <span className="hidden sm:inline text-xs text-ink-muted truncate">{doc.name}</span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            disabled={pageNumber <= 1}
            onClick={() => onChangePage(pageNumber - 1)}
            aria-label="Previous page"
            className="p-2 rounded-md border border-line text-ink-secondary hover:bg-subtle disabled:opacity-35"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={pageNumber >= doc.pageCount}
            onClick={() => onChangePage(pageNumber + 1)}
            aria-label="Next page"
            className="p-2 rounded-md border border-line text-ink-secondary hover:bg-subtle disabled:opacity-35"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>

          <div className="hidden sm:flex items-center gap-1 ml-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(2)))}
              aria-label="Zoom out"
              className="p-2 rounded-md border border-line text-ink-secondary hover:bg-subtle"
            >
              <ZoomOut className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="w-12 text-center text-xs font-mono text-ink-secondary tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, +(z + 0.2).toFixed(2)))}
              aria-label="Zoom in"
              className="p-2 rounded-md border border-line text-ink-secondary hover:bg-subtle"
            >
              <ZoomIn className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onRotatePage(pageNumber)}
            aria-label="Rotate page 90 degrees"
            title="Rotate 90°"
            className="p-2 rounded-md border border-line text-ink-secondary hover:bg-subtle"
          >
            <RotateCw className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onPrintPage(pageNumber)}
            aria-label="Print single page"
            title="Print page"
            className="hidden sm:inline-flex p-2 rounded-md border border-line text-ink-secondary hover:bg-subtle"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => (canNativeShare ? onSendPage(pageNumber) : onDownloadPage(pageNumber))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-accent rounded-lg hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 ml-1"
          >
            {canNativeShare ? (
              <>
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Send Page {pageNumber}</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download PDF</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close full preview"
            className="p-2 rounded-md text-ink-secondary hover:text-ink hover:bg-subtle ml-1"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Scrollable High-Res Canvas Area */}
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="flex-1 overflow-auto p-6 sm:p-10 flex items-start justify-center"
      >
        <canvas
          ref={canvasRef}
          className="bg-white rounded shadow-2xl max-w-none"
          aria-label={`Zoomed view of page ${pageNumber}`}
        />
      </div>
    </div>
  );
}
