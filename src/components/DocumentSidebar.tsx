import { Plus, Trash2, FileText } from 'lucide-react';
import type { UploadedPdf } from '../types/pdf';
import { formatBytes } from '../lib/pdfEngine';

interface DocumentSidebarProps {
  documents: UploadedPdf[];
  activeDocumentId: string | null;
  onSelectDocument: (id: string) => void;
  onRemoveDocument: (id: string) => void;
  onOpenUpload: () => void;
}

export function DocumentSidebar({
  documents,
  activeDocumentId,
  onSelectDocument,
  onRemoveDocument,
  onOpenUpload,
}: DocumentSidebarProps) {
  return (
    <aside
      aria-label="Uploaded PDF documents"
      className="w-full lg:w-[248px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-line flex flex-col"
    >
      <div className="px-4 py-3.5 border-b border-line flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-ink tabular-nums">
          Documents ({documents.length})
        </span>
        <button
          type="button"
          onClick={onOpenUpload}
          className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:text-accent-hover transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add PDF</span>
        </button>
      </div>

      <ul className="flex lg:flex-col overflow-x-auto lg:overflow-x-visible lg:overflow-y-auto slim-scroll divide-x lg:divide-x-0 lg:divide-y divide-line">
        {documents.map((doc) => {
          const isActive = doc.id === activeDocumentId;
          return (
            <li key={doc.id} className="min-w-[210px] lg:min-w-0 shrink-0 group relative">
              <div
                className={`flex items-start gap-2.5 px-4 py-3 transition-colors ${
                  isActive ? 'bg-accent-soft' : 'hover:bg-canvas'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectDocument(doc.id)}
                  className="flex-1 min-w-0 text-left flex items-start gap-2.5"
                >
                  <FileText
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isActive ? 'text-accent' : 'text-ink-muted'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p
                      title={doc.name}
                      className={`text-sm truncate ${
                        isActive ? 'font-semibold text-ink' : 'font-medium text-ink'
                      }`}
                    >
                      {doc.name}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted font-mono tabular-nums whitespace-nowrap">
                      {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'} · {formatBytes(doc.sizeBytes)}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveDocument(doc.id)}
                  aria-label={`Remove ${doc.name}`}
                  title="Remove document"
                  className="p-1.5 -mr-1 rounded-md text-ink-muted hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="hidden lg:block mt-auto px-4 py-4 border-t border-line text-xs text-ink-muted leading-relaxed">
        Click any page to preview it, or click Send directly on a page thumbnail to extract just that single page.
      </div>
    </aside>
  );
}
