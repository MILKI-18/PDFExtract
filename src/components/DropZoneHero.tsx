import { useState, type DragEvent } from 'react';
import { FileUp, FileText, ArrowRight, ShieldCheck } from 'lucide-react';

interface DropZoneHeroProps {
  isLoadingSample: boolean;
  isProcessingUpload: boolean;
  onOpenUpload: () => void;
  onFilesDropped: (files: FileList) => void;
  onLoadSample: () => void;
  onOpenHistory: () => void;
  historyCount: number;
}

export function DropZoneHero({
  isLoadingSample,
  isProcessingUpload,
  onOpenUpload,
  onFilesDropped,
  onLoadSample,
  onOpenHistory,
  historyCount,
}: DropZoneHeroProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const related = event.relatedTarget as Node | null;
    if (!event.currentTarget.contains(related)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      onFilesDropped(event.dataTransfer.files);
    }
  };

  return (
    <main className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-20 lg:pt-20">
      {/* Split Hero: Clear editorial headline + functional PDF upload panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <h1 className="text-[clamp(2.25rem,4.2vw,3.5rem)] leading-[1.08] font-bold tracking-[-0.03em] text-ink [text-wrap:balance]">
            Send one page, not the entire PDF.
          </h1>
          <p className="mt-5 text-base sm:text-[17px] leading-relaxed text-ink-secondary max-w-[52ch]">
            Have a 20-page PDF but only need to share page 5? Upload your document,
            inspect every page side by side, and send or download any single page as a
            clean, full-resolution PDF.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onLoadSample}
              disabled={isLoadingSample || isProcessingUpload}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-ink bg-white border border-line-strong rounded-lg hover:bg-subtle transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <FileText className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
              <span>{isLoadingSample ? 'Creating 20-page sample...' : 'Try 20-Page Sample PDF'}</span>
              <ArrowRight className="w-3.5 h-3.5 text-ink-muted shrink-0" aria-hidden="true" />
            </button>
            {historyCount > 0 && (
              <button
                type="button"
                onClick={onOpenHistory}
                className="text-sm font-medium text-ink-secondary hover:text-ink underline underline-offset-4 whitespace-nowrap shrink-0 tabular-nums"
              >
                View sent history ({historyCount})
              </button>
            )}
          </div>

          <div className="mt-8 flex items-center gap-2 text-xs text-ink-muted">
            <ShieldCheck className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
            <span>Processed entirely in your browser. Your PDFs never leave your device.</span>
          </div>
        </div>

        {/* Right: Clean Single-Elevation Drag & Drop Zone */}
        <div className="lg:col-span-6 flex">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={onOpenUpload}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenUpload();
              }
            }}
            aria-label="Upload one or more multi-page PDF files"
            className={`w-full min-h-[320px] lg:min-h-[360px] rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-8 text-center transition-colors ${
              isDragging
                ? 'border-accent bg-accent-soft'
                : 'border-line-strong bg-white hover:border-accent/60 hover:bg-white'
            }`}
          >
            {/* Subtle stacked-page visual cue built cleanly with CSS */}
            <div className="relative mb-6 w-20 h-24" aria-hidden="true">
              <div className="absolute inset-0 translate-x-2 -translate-y-1.5 rotate-3 rounded bg-subtle border border-line" />
              <div className="absolute inset-0 -translate-x-1 translate-y-1 -rotate-2 rounded bg-white border border-line-strong shadow-xs flex flex-col items-center justify-center gap-1.5">
                <FileUp className="w-7 h-7 text-accent" strokeWidth={1.75} />
                <span className="font-mono text-[10px] font-medium text-ink-muted tabular-nums">
                  p. 5 / 20
                </span>
              </div>
            </div>

            <p className="text-lg font-semibold text-ink">
              {isProcessingUpload
                ? 'Reading your PDF files...'
                : isDragging
                ? 'Drop PDF files to open'
                : 'Drop multi-page PDFs here'}
            </p>
            <p className="mt-2 text-sm text-ink-secondary max-w-[34ch]">
              Upload one or multiple PDF files at once. Select any single page or range to send.
            </p>

            <span className="mt-6 inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-accent rounded-lg hover:bg-accent-hover transition-colors whitespace-nowrap">
              {isProcessingUpload ? 'Opening...' : 'Choose PDF Files'}
            </span>

            <p className="mt-4 text-xs text-ink-muted font-mono">
              Multiple files supported · Lossless vector extraction
            </p>
          </div>
        </div>
      </section>

      {/* Hairline divider + 3-column unboxed editorial workflow steps */}
      <section className="mt-16 pt-10 border-t border-line">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
          <div>
            <h2 className="text-base font-semibold text-ink">01. Upload multi-page PDFs</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Add contracts, reports, bank statements, or slide decks—even several documents in the same session.
            </p>
          </div>
          <div>
            <h2 className="text-base font-semibold text-ink">02. Preview and pick page 5</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Browse every page thumbnail, jump directly by number, rotate if needed, and verify the exact sheet before sending.
            </p>
          </div>
          <div>
            <h2 className="text-base font-semibold text-ink">03. Send just that single page</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
              Share the standalone PDF directly via your device share sheet, email draft, WhatsApp, or instant download.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
