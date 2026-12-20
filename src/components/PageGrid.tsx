import { useState, type FormEvent } from 'react';
import {
  Check,
  Search,
  Send,
  LayoutGrid,
  Grid3X3,
  Layers,
  Square,
  RotateCw,
} from 'lucide-react';
import type { GridDensity, SelectionMode, UploadedPdf } from '../types/pdf';
import { parsePageRange } from '../lib/pdfEngine';

interface PageGridProps {
  doc: UploadedPdf;
  thumbnails: Record<number, string>;
  activePage: number;
  selectedPages: number[];
  selectionMode: SelectionMode;
  density: GridDensity;
  isBusy: boolean;
  onSelectPage: (pageNumber: number) => void;
  onToggleMultiPage: (pageNumber: number) => void;
  onSetSelectionMode: (mode: SelectionMode) => void;
  onSetDensity: (density: GridDensity) => void;
  onApplySelectedRange: (pages: number[]) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onQuickSendPage: (pageNumber: number) => void;
}

export function PageGrid({
  doc,
  thumbnails,
  activePage,
  selectedPages,
  selectionMode,
  density,
  isBusy,
  onSelectPage,
  onToggleMultiPage,
  onSetSelectionMode,
  onSetDensity,
  onApplySelectedRange,
  onSelectAll,
  onClearSelection,
  onQuickSendPage,
}: PageGridProps) {
  const [rangeInput, setRangeInput] = useState('');
  const [rangeError, setRangeError] = useState<string | null>(null);

  const selectedSet = new Set(selectedPages);

  const handleJumpOrRange = (event: FormEvent) => {
    event.preventDefault();
    const parsed = parsePageRange(rangeInput, doc.pageCount);
    if (parsed.length === 0) {
      setRangeError(`Enter page numbers between 1 and ${doc.pageCount}`);
      return;
    }
    setRangeError(null);
    if (parsed.length === 1 && selectionMode === 'single') {
      onSelectPage(parsed[0]);
      const el = document.getElementById(`pdf-page-card-${doc.id}-${parsed[0]}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      onApplySelectedRange(parsed);
      const el = document.getElementById(`pdf-page-card-${doc.id}-${parsed[0]}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const gridColsClass =
    density === 'compact'
      ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4'
      : 'grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5';

  return (
    <section className="flex-1 min-w-0 flex flex-col bg-canvas">
      {/* Contextual Workspace Toolbar */}
      <div className="bg-white border-b border-line px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold text-ink truncate" title={doc.name}>
              {doc.name}
            </h1>
            <p className="text-xs text-ink-muted font-mono tabular-nums">
              {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'}
              {selectionMode === 'multi' && selectedPages.length > 0
                ? ` · ${selectedPages.length} selected`
                : ` · Viewing page ${activePage}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Page jump / range input */}
          <form onSubmit={handleJumpOrRange} className="relative flex items-center">
            <Search
              className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={rangeInput}
              onChange={(e) => {
                setRangeInput(e.target.value);
                if (rangeError) setRangeError(null);
              }}
              placeholder={selectionMode === 'multi' ? 'e.g. 5, 8-10' : `Jump (1–${doc.pageCount})`}
              aria-label="Jump to page or enter page range"
              className="w-[140px] sm:w-[162px] pl-8 pr-2.5 py-1.5 text-xs font-mono bg-canvas border border-line rounded-lg text-ink placeholder:text-ink-muted focus:bg-white focus:border-accent focus:outline-none tabular-nums"
            />
          </form>

          {/* Single vs Multi-page mode segmented toggle */}
          <div
            role="group"
            aria-label="Selection mode"
            className="inline-flex items-center p-0.5 bg-subtle rounded-lg border border-line"
          >
            <button
              type="button"
              onClick={() => onSetSelectionMode('single')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectionMode === 'single'
                  ? 'bg-white text-ink shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Square className="w-3 h-3" aria-hidden="true" />
              <span>Single page</span>
            </button>
            <button
              type="button"
              onClick={() => onSetSelectionMode('multi')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectionMode === 'multi'
                  ? 'bg-white text-ink shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Layers className="w-3 h-3" aria-hidden="true" />
              <span>Multi-select</span>
            </button>
          </div>

          {/* Grid density toggle */}
          <div
            role="group"
            aria-label="Thumbnail size"
            className="hidden sm:inline-flex items-center p-0.5 bg-subtle rounded-lg border border-line"
          >
            <button
              type="button"
              onClick={() => onSetDensity('standard')}
              aria-label="Standard thumbnails"
              title="Standard thumbnails"
              className={`p-1.5 rounded-md transition-colors ${
                density === 'standard'
                  ? 'bg-white text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onSetDensity('compact')}
              aria-label="Compact thumbnails"
              title="Compact thumbnails"
              className={`p-1.5 rounded-md transition-colors ${
                density === 'compact'
                  ? 'bg-white text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Inline subtle helper bar for range errors or multi-select actions */}
      {(rangeError || selectionMode === 'multi') && (
        <div className="px-4 sm:px-6 py-2 bg-white border-b border-line flex flex-wrap items-center justify-between gap-2 text-xs">
          {rangeError ? (
            <span className="text-red-700 font-medium">{rangeError}</span>
          ) : (
            <span className="text-ink-secondary">
              Check the pages you want to extract individually or combine into one PDF.
            </span>
          )}

          {selectionMode === 'multi' && (
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={onSelectAll}
                className="font-medium text-accent hover:text-accent-hover whitespace-nowrap"
              >
                Select all
              </button>
              {selectedPages.length > 0 && (
                <button
                  type="button"
                  onClick={onClearSelection}
                  className="font-medium text-ink-secondary hover:text-ink whitespace-nowrap"
                >
                  Clear selection
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Scrollable Page Thumbnail Grid */}
      <div className="flex-1 overflow-y-auto slim-scroll p-4 sm:p-6">
        <div className={`grid ${gridColsClass}`}>
          {doc.dimensions.map((dim) => {
            const pageNum = dim.pageNumber;
            const thumb = thumbnails[pageNum];
            const extraRot = doc.rotations[pageNum] ?? 0;
            const effectiveRot = (dim.nativeRotation + extraRot) % 360;
            const isLandscape = effectiveRot === 90 || effectiveRot === 270
              ? dim.heightPt > dim.widthPt
              : dim.widthPt > dim.heightPt;
            const aspectRatio = isLandscape
              ? `${Math.max(dim.widthPt, dim.heightPt)} / ${Math.min(dim.widthPt, dim.heightPt)}`
              : `${Math.min(dim.widthPt, dim.heightPt)} / ${Math.max(dim.widthPt, dim.heightPt)}`;

            const isActiveSingle = selectionMode === 'single' && activePage === pageNum;
            const isChecked = selectionMode === 'multi' && selectedSet.has(pageNum);
            const isHighlighted = isActiveSingle || isChecked;

            return (
              <article
                key={pageNum}
                id={`pdf-page-card-${doc.id}-${pageNum}`}
                className="group flex flex-col"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    selectionMode === 'multi' ? onToggleMultiPage(pageNum) : onSelectPage(pageNum)
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (selectionMode === 'multi') onToggleMultiPage(pageNum);
                      else onSelectPage(pageNum);
                    }
                  }}
                  aria-label={
                    selectionMode === 'multi'
                      ? `${isChecked ? 'Deselect' : 'Select'} page ${pageNum}`
                      : `Preview page ${pageNum} of ${doc.pageCount}`
                  }
                  aria-pressed={isHighlighted}
                  style={{ aspectRatio }}
                  className={`relative w-full bg-white rounded-md overflow-hidden transition-shadow ${
                    isHighlighted ? 'pdf-sheet-selected' : 'pdf-sheet hover:shadow-md'
                  }`}
                >
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={`Page ${pageNum} of ${doc.name}`}
                      className="w-full h-full object-contain bg-white select-none"
                      draggable={false}
                    />
                  ) : (
                    <div className="w-full h-full bg-white flex flex-col items-center justify-center p-3 gap-2">
                      <div className="w-3/4 h-2 bg-subtle rounded" />
                      <div className="w-2/3 h-2 bg-subtle rounded" />
                      <div className="w-1/2 h-2 bg-subtle rounded" />
                      <span className="mt-2 font-mono text-[11px] text-ink-muted tabular-nums">
                        {pageNum}
                      </span>
                    </div>
                  )}

                  {/* Multi-select checkbox */}
                  {selectionMode === 'multi' && (
                    <div
                      aria-hidden="true"
                      className={`absolute top-2.5 left-2.5 w-6 h-6 rounded-md border flex items-center justify-center transition-colors ${
                        isChecked
                          ? 'bg-accent border-accent text-white'
                          : 'bg-white/95 border-line-strong text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                    </div>
                  )}

                  {/* Quick rotation indicator */}
                  {extraRot % 360 !== 0 && (
                    <div
                      title={`Rotated ${extraRot}°`}
                      className="absolute top-2.5 right-2.5 p-1 rounded bg-white/95 border border-line text-ink-secondary"
                    >
                      <RotateCw className="w-3 h-3" aria-hidden="true" />
                    </div>
                  )}

                  {/* Quick single-page Send button overlay on hover/active */}
                  {selectionMode === 'single' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectPage(pageNum);
                        onQuickSendPage(pageNum);
                      }}
                      className={`absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md bg-accent text-white hover:bg-accent-hover shadow-sm transition-opacity whitespace-nowrap ${
                        isActiveSingle
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                      }`}
                    >
                      <Send className="w-3 h-3" aria-hidden="true" />
                      <span>Send p.{pageNum}</span>
                    </button>
                  )}
                </div>

                {/* Unboxed quiet caption below paper sheet */}
                <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      isHighlighted ? 'font-semibold text-accent' : 'text-ink-secondary'
                    }`}
                  >
                    Page {pageNum}
                  </span>
                  {doc.customNames[pageNum] ? (
                    <span className="text-[11px] text-ink-muted truncate">
                      {doc.customNames[pageNum]}
                    </span>
                  ) : (
                    <span className="text-[11px] text-ink-muted tabular-nums">
                      of {doc.pageCount}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
