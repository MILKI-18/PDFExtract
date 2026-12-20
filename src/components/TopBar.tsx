import { Upload } from 'lucide-react';

interface TopBarProps {
  hasDocuments: boolean;
  historyCount: number;
  isLoadingSample: boolean;
  onGoHome: () => void;
  onOpenUpload: () => void;
  onLoadSample: () => void;
  onOpenHistory: () => void;
  onOpenGuide: () => void;
}

export function TopBar({
  hasDocuments,
  historyCount,
  isLoadingSample,
  onGoHome,
  onOpenUpload,
  onLoadSample,
  onOpenHistory,
  onOpenGuide,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-line px-4 sm:px-6 lg:px-8">
      <div className="h-full max-w-[1600px] mx-auto flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          className="text-lg font-bold tracking-tight text-ink whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
        >
          PageSend
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-secondary"
        >
          <button
            type="button"
            onClick={onGoHome}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-ink ${
              hasDocuments ? 'text-ink-secondary' : 'text-ink'
            }`}
          >
            Workspace
          </button>
          <button
            type="button"
            onClick={onLoadSample}
            disabled={isLoadingSample}
            className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-ink disabled:opacity-50"
          >
            {isLoadingSample ? 'Generating...' : 'Sample 20-Page PDF'}
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-ink tabular-nums"
          >
            {historyCount > 0 ? `Sent History (${historyCount})` : 'Sent History'}
          </button>
          <button
            type="button"
            onClick={onOpenGuide}
            className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-ink"
          >
            How it works
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-accent rounded-lg hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Upload PDF</span>
          </button>
        </div>
      </div>
    </header>
  );
}
