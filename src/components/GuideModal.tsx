import { X } from 'lucide-react';

interface GuideModalProps {
  onClose: () => void;
}

export function GuideModal({ onClose }: GuideModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="How PageSend works"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-white rounded-xl border border-line shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-ink">How to send just one page</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-subtle"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-5 text-sm leading-relaxed text-ink-secondary">
          <div>
            <h3 className="font-semibold text-ink">01. Upload one or many PDFs</h3>
            <p className="mt-1">
              Every uploaded document stays inside your browser memory. Nothing is uploaded to any external server.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-ink">02. Select page 5 (or any page)</h3>
            <p className="mt-1">
              Click any page thumbnail or type its number in the Jump box. PageSend extracts only that exact page at original vector resolution—preserving fonts, links, images, and selectable text.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-ink">03. Send via Share Sheet, Email, or WhatsApp</h3>
            <p className="mt-1">
              On phones, tablets, and supported desktop browsers, clicking Send opens your native share menu with just that single-page PDF attached. On desktop browsers that restrict direct file sharing, use Download, Email, or WhatsApp to save and send only the extracted page.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-ink">04. Sending several separate pages</h3>
            <p className="mt-1">
              Switch to Multi-select to check several pages (for example 3, 5, and 20). You can download each as its own single-page PDF inside a ZIP archive, send them one by one, or combine just those pages.
            </p>
          </div>
        </div>

        <div className="px-6 py-4 bg-canvas border-t border-line flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-semibold text-white bg-accent rounded-lg hover:bg-accent-hover transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
