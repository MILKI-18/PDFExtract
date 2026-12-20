import { useMemo, useState } from 'react';
import { Check, Copy, Download, Mail, X } from 'lucide-react';
import { formatBytes } from '../lib/pdfEngine';

interface EmailComposeModalProps {
  sourceName: string;
  pageNumber: number;
  outputFilename: string;
  sizeBytes: number | null;
  onClose: () => void;
  onPrepareAndDownload: (recipient: string, subject: string, body: string) => Promise<void>;
}

export function EmailComposeModal({
  sourceName,
  pageNumber,
  outputFilename,
  sizeBytes,
  onClose,
  onPrepareAndDownload,
}: EmailComposeModalProps) {
  const [recipient, setRecipient] = useState('');
  const [subject, setSubject] = useState(`Page ${pageNumber} — ${sourceName.replace(/\.pdf$/i, '')}`);
  const [body, setBody] = useState(
    `Hi,\n\nAttached is page ${pageNumber} extracted from ${sourceName} as a standalone PDF (${outputFilename}).\n\nBest regards,`
  );
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [isWorking, setIsWorking] = useState(false);

  const mailtoHref = useMemo(() => {
    const params = new URLSearchParams({
      subject,
      body,
    });
    return `mailto:${encodeURIComponent(recipient.trim())}?${params.toString().replace(/\+/g, '%20')}`;
  }, [recipient, subject, body]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${subject}\n\n${body}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure silently
    }
  };

  const handleDownloadAndLaunch = async () => {
    setIsWorking(true);
    try {
      await onPrepareAndDownload(recipient, subject, body);
      setDownloaded(true);
      // Activate standard mailto anchor link without window.open
      const anchor = document.createElement('a');
      anchor.href = mailtoHref;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Email page ${pageNumber}`}
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-white rounded-xl border border-line shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-ink">
            Email Page {pageNumber} as PDF
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close email dialog"
            className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-subtle"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4">
          <div className="px-3.5 py-2.5 rounded-lg bg-canvas border border-line flex items-center justify-between gap-3 text-xs">
            <span className="font-mono text-ink truncate">{outputFilename}</span>
            <span className="font-mono text-ink-muted whitespace-nowrap shrink-0 tabular-nums">
              {sizeBytes !== null ? formatBytes(sizeBytes) : '1 page'}
            </span>
          </div>

          <div>
            <label htmlFor="email-to" className="block text-xs font-medium text-ink-secondary mb-1.5">
              To (optional)
            </label>
            <input
              id="email-to"
              type="email"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="colleague@company.com"
              className="w-full px-3 py-2 text-sm bg-white border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="email-subject" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Subject
            </label>
            <input
              id="email-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-line rounded-lg text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="email-body" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Message
            </label>
            <textarea
              id="email-body"
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-line rounded-lg text-ink focus:border-accent focus:outline-none resize-none"
            />
          </div>

          <p className="text-xs text-ink-muted leading-relaxed">
            Web browsers cannot silently attach files inside desktop mail apps. Clicking below saves{' '}
            <span className="font-mono text-ink-secondary">{outputFilename}</span> and opens your
            mail draft so you can drop the single-page file right in.
          </p>

          {downloaded && (
            <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              Single-page PDF downloaded. Attach {outputFilename} to your open email draft.
            </p>
          )}
        </div>

        <div className="px-6 py-4 bg-canvas border-t border-line flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-ink-secondary hover:text-ink rounded-lg hover:bg-white border border-transparent hover:border-line transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>Copied message</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy message</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-ink-secondary hover:text-ink rounded-lg"
            >
              Close
            </button>
            <button
              type="button"
              disabled={isWorking}
              onClick={handleDownloadAndLaunch}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-accent rounded-lg hover:bg-accent-hover transition-colors disabled:opacity-50"
            >
              {downloaded ? (
                <Download className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Mail className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{downloaded ? 'Download Again' : 'Download & Open Mail'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
