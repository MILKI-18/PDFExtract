import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Mail,
  Maximize2,
  MessageCircle,
  Printer,
  RotateCw,
  Send,
  FolderArchive,
  Layers,
  ListChecks,
} from 'lucide-react';
import type { SelectionMode, UploadedPdf } from '../types/pdf';
import {
  type PdfJsDocument,
  defaultMultiPageFilename,
  defaultSinglePageFilename,
  formatBytes,
  formatPageRangeCompact,
  formatPaperSize,
  renderPageToCanvas,
} from '../lib/pdfEngine';

interface PageInspectorProps {
  doc: UploadedPdf;
  pdfProxy: PdfJsDocument | null;
  activePage: number;
  selectedPages: number[];
  selectionMode: SelectionMode;
  singlePageSizeBytes: number | null;
  canNativeShare: boolean;
  isBusy: boolean;
  onChangeActivePage: (pageNumber: number) => void;
  onRotatePage: (pageNumber: number) => void;
  onRenamePage: (pageNumber: number, customName: string) => void;
  onExpandPreview: (pageNumber: number) => void;
  onNativeShareSingle: (pageNumber: number) => void;
  onDownloadSingle: (pageNumber: number) => void;
  onOpenEmailSingle: (pageNumber: number) => void;
  onWhatsAppSingle: (pageNumber: number) => void;
  onPrintSingle: (pageNumber: number) => void;
  onDownloadZipSeparate: (pages: number[]) => void;
  onDownloadCombined: (pages: number[]) => void;
  onNativeShareCombined: (pages: number[]) => void;
  onOpenBatchSendQueue: (pages: number[]) => void;
}

export function PageInspector({
  doc,
  pdfProxy,
  activePage,
  selectedPages,
  selectionMode,
  singlePageSizeBytes,
  canNativeShare,
  isBusy,
  onChangeActivePage,
  onRotatePage,
  onRenamePage,
  onExpandPreview,
  onNativeShareSingle,
  onDownloadSingle,
  onOpenEmailSingle,
  onWhatsAppSingle,
  onPrintSingle,
  onDownloadZipSeparate,
  onDownloadCombined,
  onNativeShareCombined,
  onOpenBatchSendQueue,
}: PageInspectorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isRenderingPreview, setIsRenderingPreview] = useState(false);

  const dim = doc.dimensions[activePage - 1];
  const extraRotation = doc.rotations[activePage] ?? 0;
  const outputFilename =
    doc.customNames[activePage] ?? defaultSinglePageFilename(doc.name, activePage);

  useEffect(() => {
    if (!pdfProxy || !canvasRef.current || selectionMode === 'multi') return;
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    setIsRenderingPreview(true);
    renderPageToCanvas(pdfProxy, activePage, canvasRef.current, 324, extraRotation)
      .then((task) => {
        if (cancelled) {
          task.cancel();
          return;
        }
        renderTask = task;
        return task.promise;
      })
      .catch(() => {
        // Ignore cancelled render errors when user clicks rapidly between pages
      })
      .finally(() => {
        if (!cancelled) setIsRenderingPreview(false);
      });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfProxy, activePage, extraRotation, selectionMode]);

  if (selectionMode === 'multi') {
    const sorted = [...selectedPages].sort((a, b) => a - b);
    const rangeSummary = formatPageRangeCompact(sorted);
    const combinedName =
      sorted.length > 0 ? defaultMultiPageFilename(doc.name, sorted) : 'No pages selected';

    return (
      <aside
        aria-label="Multi-page export panel"
        className="w-full lg:w-[372px] xl:w-[396px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-line flex flex-col"
      >
        <div className="px-5 py-4 border-b border-line">
          <h2 className="text-base font-semibold text-ink">
            {sorted.length === 0
              ? 'Select pages to send'
              : `${sorted.length} ${sorted.length === 1 ? 'page' : 'pages'} selected`}
          </h2>
          <p className="mt-1 text-xs text-ink-muted font-mono tabular-nums">
            {sorted.length === 0 ? 'Check one or more pages in the grid' : `Pages: ${rangeSummary}`}
          </p>
        </div>

        <div className="p-5 flex-1 overflow-y-auto slim-scroll flex flex-col gap-6">
          {sorted.length === 0 ? (
            <p className="text-sm text-ink-secondary leading-relaxed">
              Pick the pages you need from <span className="font-medium text-ink">{doc.name}</span>.
              You can then download each page as its own separate PDF file, combine them into one PDF,
              or send them one by one.
            </p>
          ) : (
            <>
              <div className="p-4 rounded-lg bg-canvas border border-line">
                <p className="text-xs font-medium text-ink-secondary">Option 1 — Keep pages separate</p>
                <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                  Creates {sorted.length} individual single-page PDF files bundled inside one ZIP download.
                </p>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onDownloadZipSeparate(sorted)}
                  className="mt-3 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-accent rounded-lg hover:bg-accent-hover transition-colors disabled:opacity-50"
                >
                  <FolderArchive className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Download {sorted.length} Single PDFs (ZIP)</span>
                </button>
              </div>

              <div className="p-4 rounded-lg bg-canvas border border-line">
                <p className="text-xs font-medium text-ink-secondary">Option 2 — Send one by one</p>
                <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                  Step through each selected page and share or download it individually without losing your place.
                </p>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onOpenBatchSendQueue(sorted)}
                  className="mt-3 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-ink bg-white border border-line-strong rounded-lg hover:bg-subtle transition-colors disabled:opacity-50"
                >
                  <ListChecks className="w-4 h-4 shrink-0 text-accent" aria-hidden="true" />
                  <span>Send Pages Individually ({sorted.length})</span>
                </button>
              </div>

              <div className="p-4 rounded-lg bg-canvas border border-line">
                <p className="text-xs font-medium text-ink-secondary">Option 3 — Combine into one PDF</p>
                <p className="mt-1 text-xs text-ink-muted font-mono truncate" title={combinedName}>
                  {combinedName}
                </p>
                <div className="mt-3 flex flex-col gap-2">
                  {canNativeShare && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onNativeShareCombined(sorted)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-ink bg-white border border-line-strong rounded-lg hover:bg-subtle transition-colors disabled:opacity-50"
                    >
                      <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Share Combined PDF</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onDownloadCombined(sorted)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-ink bg-white border border-line-strong rounded-lg hover:bg-subtle transition-colors disabled:opacity-50"
                  >
                    <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Download Combined PDF</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label={`Page ${activePage} preview and send actions`}
      className="w-full lg:w-[372px] xl:w-[396px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-line flex flex-col"
    >
      {/* Inspector Header with prev/next single-page navigation */}
      <div className="px-5 py-3.5 border-b border-line flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-ink tabular-nums">
            Page {activePage} <span className="font-normal text-ink-muted">of {doc.pageCount}</span>
          </h2>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={activePage <= 1}
            onClick={() => onChangeActivePage(activePage - 1)}
            aria-label="Previous page"
            className="p-1.5 rounded-md border border-line text-ink-secondary hover:bg-subtle hover:text-ink disabled:opacity-35 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={activePage >= doc.pageCount}
            onClick={() => onChangeActivePage(activePage + 1)}
            aria-label="Next page"
            className="p-1.5 rounded-md border border-line text-ink-secondary hover:bg-subtle hover:text-ink disabled:opacity-35 transition-colors"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Scrollable Inspector Content */}
      <div className="flex-1 overflow-y-auto slim-scroll p-5 flex flex-col gap-5">
        {/* Crisp Live Single-Page Preview */}
        <div className="rounded-lg bg-canvas border border-line p-4 flex flex-col items-center">
          <div className="relative flex items-center justify-center min-h-[210px] w-full">
            <canvas
              ref={canvasRef}
              onClick={() => onExpandPreview(activePage)}
              className={`max-w-full h-auto rounded bg-white pdf-sheet cursor-zoom-in transition-opacity ${
                isRenderingPreview ? 'opacity-70' : 'opacity-100'
              }`}
              aria-label={`Live preview of page ${activePage}`}
            />
          </div>

          <div className="mt-3 w-full flex items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={() => onRotatePage(activePage)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-medium text-ink-secondary hover:text-ink hover:bg-white border border-transparent hover:border-line transition-colors whitespace-nowrap"
            >
              <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Rotate 90°</span>
            </button>
            <button
              type="button"
              onClick={() => onExpandPreview(activePage)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-medium text-ink-secondary hover:text-ink hover:bg-white border border-transparent hover:border-line transition-colors whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Full preview</span>
            </button>
          </div>
        </div>

        {/* Unboxed Page Metadata */}
        <div className="text-xs text-ink-muted font-mono tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
          {dim && (
            <span>{formatPaperSize(dim.widthPt, dim.heightPt, dim.nativeRotation + extraRotation)}</span>
          )}
          <span aria-hidden="true">·</span>
          <span>
            {singlePageSizeBytes !== null ? formatBytes(singlePageSizeBytes) : 'Measuring...'}
          </span>
          {extraRotation % 360 !== 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>Rotated {extraRotation}°</span>
            </>
          )}
        </div>

        {/* Editable single-page filename */}
        <div>
          <label
            htmlFor="output-filename-input"
            className="block text-xs font-medium text-ink-secondary mb-1.5"
          >
            Single-page PDF filename
          </label>
          <input
            id="output-filename-input"
            type="text"
            value={outputFilename}
            onChange={(e) => onRenamePage(activePage, e.target.value)}
            className="w-full px-3 py-2 text-xs font-mono bg-canvas border border-line rounded-lg text-ink focus:bg-white focus:border-accent focus:outline-none"
          />
        </div>

        {/* Primary & Secondary Send Actions */}
        <div className="flex flex-col gap-2.5 pt-1">
          {canNativeShare ? (
            <>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onNativeShareSingle(activePage)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-accent rounded-lg hover:bg-accent-hover transition-colors disabled:opacity-50"
              >
                <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Send Page {activePage} as PDF</span>
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onDownloadSingle(activePage)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-ink bg-white border border-line-strong rounded-lg hover:bg-subtle transition-colors disabled:opacity-50"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Download Page {activePage} PDF</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onDownloadSingle(activePage)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-accent rounded-lg hover:bg-accent-hover transition-colors disabled:opacity-50"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Download Page {activePage} PDF</span>
              </button>
              <p className="text-xs text-ink-muted leading-relaxed">
                This browser saves the standalone page directly. Use Email or WhatsApp below to send it right away.
              </p>
            </>
          )}

          {/* Direct app handoff actions */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onOpenEmailSingle(activePage)}
              className="inline-flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-lg border border-line bg-white text-ink-secondary hover:text-ink hover:bg-canvas transition-colors disabled:opacity-50"
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
              <span className="text-xs font-medium whitespace-nowrap">Email</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onWhatsAppSingle(activePage)}
              className="inline-flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-lg border border-line bg-white text-ink-secondary hover:text-ink hover:bg-canvas transition-colors disabled:opacity-50"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span className="text-xs font-medium whitespace-nowrap">WhatsApp</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onPrintSingle(activePage)}
              className="inline-flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-lg border border-line bg-white text-ink-secondary hover:text-ink hover:bg-canvas transition-colors disabled:opacity-50"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span className="text-xs font-medium whitespace-nowrap">Print</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
