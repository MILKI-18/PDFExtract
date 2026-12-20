import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import type {
  GridDensity,
  SelectionMode,
  SentHistoryEntry,
  ShareMethod,
  ToastMessage,
  UploadedPdf,
} from './types/pdf';
import {
  type PdfJsDocument,
  canSharePdfFiles,
  createSinglePagesZip,
  defaultMultiPageFilename,
  defaultSinglePageFilename,
  downloadBlob,
  ensurePdfExtension,
  extractMultiPagePdf,
  extractSinglePagePdf,
  formatPageRangeCompact,
  inspectPdfBytes,
  openPdfProxy,
  pdfBytesToBlob,
  pdfBytesToFile,
  printPdfBytes,
  renderPageThumbnail,
  sanitizeBaseName,
} from './lib/pdfEngine';
import { generateSample20PagePdf } from './lib/samplePdf';
import { appendSentHistory, clearSentHistory, loadSentHistory } from './lib/history';
import { TopBar } from './components/TopBar';
import { DropZoneHero } from './components/DropZoneHero';
import { DocumentSidebar } from './components/DocumentSidebar';
import { PageGrid } from './components/PageGrid';
import { PageInspector } from './components/PageInspector';
import { PreviewModal } from './components/PreviewModal';
import { EmailComposeModal } from './components/EmailComposeModal';
import { HistoryDrawer } from './components/HistoryDrawer';
import { GuideModal } from './components/GuideModal';
import { BatchQueueModal } from './components/BatchQueueModal';

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const proxyMapRef = useRef<Map<string, PdfJsDocument>>(new Map());

  const [documents, setDocuments] = useState<UploadedPdf[]>([]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [thumbnailsByDoc, setThumbnailsByDoc] = useState<Record<string, Record<number, string>>>({});
  const [activePage, setActivePage] = useState<number>(1);
  const [selectionMode, setSelectionMode] = useState<SelectionMode>('single');
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [density, setDensity] = useState<GridDensity>('standard');

  const [singlePageSizeBytes, setSinglePageSizeBytes] = useState<number | null>(null);
  const [isProcessingUpload, setIsProcessingUpload] = useState(false);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [isBusyAction, setIsBusyAction] = useState(false);
  const [isWindowDragging, setIsWindowDragging] = useState(false);

  const [previewPage, setPreviewPage] = useState<number | null>(null);
  const [emailPage, setEmailPage] = useState<number | null>(null);
  const [batchQueuePages, setBatchQueuePages] = useState<number[] | null>(null);
  const [batchCompletedPages, setBatchCompletedPages] = useState<number[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const [history, setHistory] = useState<SentHistoryEntry[]>(() => loadSentHistory());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const canNativeShare = useMemo(() => canSharePdfFiles(), []);

  const activeDoc = useMemo(
    () => documents.find((d) => d.id === activeDocId) ?? null,
    [documents, activeDocId]
  );

  const activeProxy = activeDoc ? proxyMapRef.current.get(activeDoc.id) ?? null : null;

  const pushToast = useCallback((message: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const recordHistory = useCallback(
    (entry: {
      outputFilename: string;
      sourceName: string;
      pagesLabel: string;
      pageCount: number;
      sizeBytes: number;
      method: ShareMethod;
    }) => {
      const updated = appendSentHistory(entry);
      setHistory(updated);
    },
    []
  );

  // Clean up pdf.js proxies on unmount
  useEffect(() => {
    const map = proxyMapRef.current;
    return () => {
      map.forEach((proxy) => {
        proxy.cleanup().catch(() => {});
      });
      map.clear();
    };
  }, []);

  // Incrementally render crisp thumbnails for active document pages (and re-render rotated pages)
  useEffect(() => {
    if (!activeDoc) return;
    const proxy = proxyMapRef.current.get(activeDoc.id);
    if (!proxy) return;

    let cancelled = false;
    const docId = activeDoc.id;
    const existingThumbs = thumbnailsByDoc[docId] ?? {};
    const pagesToRender: number[] = [];

    for (let p = 1; p <= activeDoc.pageCount; p++) {
      if (!existingThumbs[p]) {
        pagesToRender.push(p);
      }
    }

    if (pagesToRender.length === 0) return;

    const renderQueue = async () => {
      for (const pageNum of pagesToRender) {
        if (cancelled) break;
        try {
          const rot = activeDoc.rotations[pageNum] ?? 0;
          const url = await renderPageThumbnail(proxy, pageNum, 280, rot);
          if (cancelled) break;
          setThumbnailsByDoc((prev) => ({
            ...prev,
            [docId]: {
              ...(prev[docId] ?? {}),
              [pageNum]: url,
            },
          }));
        } catch {
          // Skip broken thumbnail cleanly without crashing the whole grid
        }
      }
    };

    renderQueue();
    return () => {
      cancelled = true;
    };
    // Intentionally exclude thumbnailsByDoc to prevent re-triggering loop on every rendered page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDoc?.id, activeDoc?.pageCount]);

  // Measure real extracted byte size for the currently active single page
  useEffect(() => {
    if (!activeDoc || selectionMode === 'multi') {
      setSinglePageSizeBytes(null);
      return;
    }
    let cancelled = false;
    setSinglePageSizeBytes(null);

    const rot = activeDoc.rotations[activePage] ?? 0;
    extractSinglePagePdf(activeDoc.bytes, activePage, rot)
      .then((bytes) => {
        if (!cancelled) setSinglePageSizeBytes(bytes.byteLength);
      })
      .catch(() => {
        if (!cancelled) setSinglePageSizeBytes(null);
      });

    return () => {
      cancelled = true;
    };
  }, [activeDoc, activePage, selectionMode]);

  const registerPdfBytes = useCallback(
    async (
      name: string,
      bytes: Uint8Array,
      options?: { isSample?: boolean; initialPage?: number }
    ) => {
      const { pageCount, dimensions } = await inspectPdfBytes(bytes);
      if (pageCount === 0) {
        throw new Error(`"${name}" contains no pages.`);
      }
      const proxy = await openPdfProxy(bytes);
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      proxyMapRef.current.set(id, proxy);

      const uploaded: UploadedPdf = {
        id,
        name,
        sizeBytes: bytes.byteLength,
        pageCount,
        bytes,
        dimensions,
        uploadedAt: Date.now(),
        isSample: options?.isSample,
        rotations: {},
        customNames: {},
      };

      setDocuments((prev) => [...prev, uploaded]);
      setActiveDocId(id);
      setActivePage(Math.min(pageCount, options?.initialPage ?? 1));
      setSelectionMode('single');
      setSelectedPages([]);
      return uploaded;
    },
    []
  );

  const handleFilesSelected = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      const pdfFiles = files.filter(
        (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
      );

      if (pdfFiles.length === 0) {
        pushToast('Please select PDF files (.pdf).', 'error');
        return;
      }

      setIsProcessingUpload(true);
      let loadedCount = 0;

      for (const file of pdfFiles) {
        try {
          const buffer = await file.arrayBuffer();
          const bytes = new Uint8Array(buffer);
          await registerPdfBytes(file.name, bytes);
          loadedCount++;
        } catch (err) {
          const detail = err instanceof Error ? err.message : 'Unable to read file.';
          pushToast(`Could not open ${file.name}: ${detail}`, 'error');
        }
      }

      setIsProcessingUpload(false);
      if (loadedCount > 0) {
        pushToast(
          loadedCount === 1
            ? `Opened "${pdfFiles[0].name}". Select any single page to send.`
            : `Opened ${loadedCount} PDF documents.`,
          'success'
        );
      }
    },
    [pushToast, registerPdfBytes]
  );

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      handleFilesSelected(event.target.files);
      event.target.value = '';
    }
  };

  const handleOpenUpload = () => {
    fileInputRef.current?.click();
  };

  const handleLoadSample = useCallback(async () => {
    const existingSample = documents.find((d) => d.isSample);
    if (existingSample) {
      setActiveDocId(existingSample.id);
      setActivePage(5);
      setSelectionMode('single');
      setSelectedPages([]);
      pushToast('Opened sample 20-page PDF at Page 5 (Invoice).', 'info');
      return;
    }

    setIsLoadingSample(true);
    try {
      const { bytes, filename } = await generateSample20PagePdf();
      await registerPdfBytes(filename, bytes, { isSample: true, initialPage: 5 });
      pushToast('Loaded 20-page sample PDF — Page 5 (Invoice) is selected and ready to send.', 'success');
    } catch {
      pushToast('Could not generate sample PDF. Please try again.', 'error');
    } finally {
      setIsLoadingSample(false);
    }
  }, [documents, pushToast, registerPdfBytes]);

  const handleRemoveDocument = (id: string) => {
    const proxy = proxyMapRef.current.get(id);
    if (proxy) {
      proxy.cleanup().catch(() => {});
      proxyMapRef.current.delete(id);
    }
    setThumbnailsByDoc((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setDocuments((prev) => {
      const remaining = prev.filter((d) => d.id !== id);
      if (activeDocId === id) {
        const nextDoc = remaining[remaining.length - 1] ?? null;
        setActiveDocId(nextDoc ? nextDoc.id : null);
        setActivePage(1);
        setSelectedPages([]);
      }
      return remaining;
    });
  };

  const handleSelectDocument = (id: string) => {
    setActiveDocId(id);
    setActivePage(1);
    setSelectionMode('single');
    setSelectedPages([]);
  };

  const handleGoHome = () => {
    setActiveDocId(null);
  };

  const handleRotatePage = async (pageNumber: number) => {
    if (!activeDoc) return;
    const nextRotation = ((activeDoc.rotations[pageNumber] ?? 0) + 90) % 360;
    const docId = activeDoc.id;

    setDocuments((prev) =>
      prev.map((d) =>
        d.id === docId
          ? { ...d, rotations: { ...d.rotations, [pageNumber]: nextRotation } }
          : d
      )
    );

    // Update thumbnail immediately to reflect rotation
    const proxy = proxyMapRef.current.get(docId);
    if (proxy) {
      try {
        const thumb = await renderPageThumbnail(proxy, pageNumber, 280, nextRotation);
        setThumbnailsByDoc((prev) => ({
          ...prev,
          [docId]: { ...(prev[docId] ?? {}), [pageNumber]: thumb },
        }));
      } catch {
        // Ignore single thumbnail refresh failure
      }
    }
  };

  const handleRenamePage = (pageNumber: number, value: string) => {
    if (!activeDoc) return;
    const docId = activeDoc.id;
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === docId
          ? { ...d, customNames: { ...d.customNames, [pageNumber]: value } }
          : d
      )
    );
  };

  const getOutputFilename = (doc: UploadedPdf, pageNumber: number) => {
    const custom = doc.customNames[pageNumber]?.trim();
    return custom ? ensurePdfExtension(custom) : defaultSinglePageFilename(doc.name, pageNumber);
  };

  const markBatchDone = (pageNumber: number) => {
    setBatchCompletedPages((prev) => (prev.includes(pageNumber) ? prev : [...prev, pageNumber]));
  };

  const handleDownloadSingle = async (pageNumber: number) => {
    if (!activeDoc) return;
    setIsBusyAction(true);
    try {
      const rot = activeDoc.rotations[pageNumber] ?? 0;
      const bytes = await extractSinglePagePdf(activeDoc.bytes, pageNumber, rot);
      const filename = getOutputFilename(activeDoc, pageNumber);
      downloadBlob(pdfBytesToBlob(bytes), filename);
      recordHistory({
        outputFilename: filename,
        sourceName: activeDoc.name,
        pagesLabel: String(pageNumber),
        pageCount: 1,
        sizeBytes: bytes.byteLength,
        method: 'download',
      });
      markBatchDone(pageNumber);
      pushToast(`Downloaded Page ${pageNumber} as ${filename}`, 'success');
    } catch {
      pushToast(`Could not extract Page ${pageNumber}.`, 'error');
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleNativeShareSingle = async (pageNumber: number) => {
    if (!activeDoc) return;
    setIsBusyAction(true);
    try {
      const rot = activeDoc.rotations[pageNumber] ?? 0;
      const bytes = await extractSinglePagePdf(activeDoc.bytes, pageNumber, rot);
      const filename = getOutputFilename(activeDoc, pageNumber);
      const file = pdfBytesToFile(bytes, filename);

      if (canSharePdfFiles() && navigator.share) {
        await navigator.share({
          files: [file],
          title: filename,
          text: `Page ${pageNumber} from ${activeDoc.name}`,
        });
        recordHistory({
          outputFilename: filename,
          sourceName: activeDoc.name,
          pagesLabel: String(pageNumber),
          pageCount: 1,
          sizeBytes: bytes.byteLength,
          method: 'share-sheet',
        });
        markBatchDone(pageNumber);
        pushToast(`Shared Page ${pageNumber} (${filename})`, 'success');
      } else {
        downloadBlob(pdfBytesToBlob(bytes), filename);
        recordHistory({
          outputFilename: filename,
          sourceName: activeDoc.name,
          pagesLabel: String(pageNumber),
          pageCount: 1,
          sizeBytes: bytes.byteLength,
          method: 'download',
        });
        markBatchDone(pageNumber);
        pushToast(`Saved ${filename} — attach it in your preferred app.`, 'info');
      }
    } catch (err) {
      // User cancelling native share sheet throws AbortError; don't alarm them
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      pushToast('Device sharing was unavailable here. Use Download or Email instead.', 'info');
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleWhatsAppSingle = async (pageNumber: number) => {
    if (!activeDoc) return;
    setIsBusyAction(true);
    try {
      const rot = activeDoc.rotations[pageNumber] ?? 0;
      const bytes = await extractSinglePagePdf(activeDoc.bytes, pageNumber, rot);
      const filename = getOutputFilename(activeDoc, pageNumber);

      // On mobile/supported browsers, native share sheet directly attaches the PDF into WhatsApp!
      if (canSharePdfFiles() && navigator.share) {
        const file = pdfBytesToFile(bytes, filename);
        try {
          await navigator.share({
            files: [file],
            title: filename,
            text: `Page ${pageNumber} from ${activeDoc.name}`,
          });
          recordHistory({
            outputFilename: filename,
            sourceName: activeDoc.name,
            pagesLabel: String(pageNumber),
            pageCount: 1,
            sizeBytes: bytes.byteLength,
            method: 'whatsapp',
          });
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') return;
        }
      }

      // Desktop fallback: download standalone PDF + open WhatsApp Web message via anchor (no window.open)
      downloadBlob(pdfBytesToBlob(bytes), filename);
      recordHistory({
        outputFilename: filename,
        sourceName: activeDoc.name,
        pagesLabel: String(pageNumber),
        pageCount: 1,
        sizeBytes: bytes.byteLength,
        method: 'whatsapp',
      });
      const text = encodeURIComponent(
        `Sending Page ${pageNumber} from ${activeDoc.name} (${filename}).`
      );
      const anchor = document.createElement('a');
      anchor.href = `https://wa.me/?text=${text}`;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      pushToast(`Downloaded ${filename}. Attach it in your WhatsApp chat.`, 'success');
    } finally {
      setIsBusyAction(false);
    }
  };

  const handlePrepareEmailDownload = async (pageNumber: number) => {
    if (!activeDoc) return;
    const rot = activeDoc.rotations[pageNumber] ?? 0;
    const bytes = await extractSinglePagePdf(activeDoc.bytes, pageNumber, rot);
    const filename = getOutputFilename(activeDoc, pageNumber);
    downloadBlob(pdfBytesToBlob(bytes), filename);
    recordHistory({
      outputFilename: filename,
      sourceName: activeDoc.name,
      pagesLabel: String(pageNumber),
      pageCount: 1,
      sizeBytes: bytes.byteLength,
      method: 'email',
    });
    pushToast(`Downloaded ${filename} and opened your email draft.`, 'success');
  };

  const handlePrintSingle = async (pageNumber: number) => {
    if (!activeDoc) return;
    setIsBusyAction(true);
    try {
      const rot = activeDoc.rotations[pageNumber] ?? 0;
      const bytes = await extractSinglePagePdf(activeDoc.bytes, pageNumber, rot);
      const filename = getOutputFilename(activeDoc, pageNumber);
      printPdfBytes(bytes);
      recordHistory({
        outputFilename: filename,
        sourceName: activeDoc.name,
        pagesLabel: String(pageNumber),
        pageCount: 1,
        sizeBytes: bytes.byteLength,
        method: 'print',
      });
    } catch {
      pushToast(`Could not prepare Page ${pageNumber} for printing.`, 'error');
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleDownloadZipSeparate = async (pages: number[]) => {
    if (!activeDoc || pages.length === 0) return;
    setIsBusyAction(true);
    try {
      const zipBlob = await createSinglePagesZip(
        activeDoc.bytes,
        activeDoc.name,
        pages,
        activeDoc.rotations,
        activeDoc.customNames
      );
      const zipName = `${sanitizeBaseName(activeDoc.name)}-${pages.length}-single-pages.zip`;
      downloadBlob(zipBlob, zipName);
      recordHistory({
        outputFilename: zipName,
        sourceName: activeDoc.name,
        pagesLabel: formatPageRangeCompact(pages),
        pageCount: pages.length,
        sizeBytes: zipBlob.size,
        method: 'zip',
      });
      pushToast(`Downloaded ${pages.length} separate single-page PDFs as ${zipName}`, 'success');
    } catch {
      pushToast('Could not create ZIP archive.', 'error');
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleDownloadCombined = async (pages: number[]) => {
    if (!activeDoc || pages.length === 0) return;
    setIsBusyAction(true);
    try {
      const bytes = await extractMultiPagePdf(activeDoc.bytes, pages, activeDoc.rotations);
      const filename = defaultMultiPageFilename(activeDoc.name, pages);
      downloadBlob(pdfBytesToBlob(bytes), filename);
      recordHistory({
        outputFilename: filename,
        sourceName: activeDoc.name,
        pagesLabel: formatPageRangeCompact(pages),
        pageCount: pages.length,
        sizeBytes: bytes.byteLength,
        method: 'combined',
      });
      pushToast(`Downloaded combined PDF: ${filename}`, 'success');
    } catch {
      pushToast('Could not build combined PDF.', 'error');
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleNativeShareCombined = async (pages: number[]) => {
    if (!activeDoc || pages.length === 0) return;
    setIsBusyAction(true);
    try {
      const bytes = await extractMultiPagePdf(activeDoc.bytes, pages, activeDoc.rotations);
      const filename = defaultMultiPageFilename(activeDoc.name, pages);
      const file = pdfBytesToFile(bytes, filename);
      if (canSharePdfFiles() && navigator.share) {
        await navigator.share({
          files: [file],
          title: filename,
          text: `Pages ${formatPageRangeCompact(pages)} from ${activeDoc.name}`,
        });
        recordHistory({
          outputFilename: filename,
          sourceName: activeDoc.name,
          pagesLabel: formatPageRangeCompact(pages),
          pageCount: pages.length,
          sizeBytes: bytes.byteLength,
          method: 'share-sheet',
        });
        pushToast(`Shared ${filename}`, 'success');
      } else {
        downloadBlob(pdfBytesToBlob(bytes), filename);
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      pushToast('Could not open device share menu. Use Download instead.', 'info');
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleToggleMultiPage = (pageNumber: number) => {
    setSelectedPages((prev) =>
      prev.includes(pageNumber)
        ? prev.filter((p) => p !== pageNumber)
        : [...prev, pageNumber].sort((a, b) => a - b)
    );
  };

  const handleSetSelectionMode = (mode: SelectionMode) => {
    setSelectionMode(mode);
    if (mode === 'multi' && selectedPages.length === 0) {
      setSelectedPages([activePage]);
    }
  };

  const handleApplySelectedRange = (pages: number[]) => {
    setSelectionMode('multi');
    setSelectedPages(pages);
  };

  const handleQuickSendPage = (pageNumber: number) => {
    if (canNativeShare) {
      handleNativeShareSingle(pageNumber);
    } else {
      handleDownloadSingle(pageNumber);
    }
  };

  // Allow dropping additional PDFs directly anywhere onto the workspace
  const handleWindowDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!activeDoc) return;
    if (event.dataTransfer.types.includes('Files')) {
      event.preventDefault();
      if (!isWindowDragging) setIsWindowDragging(true);
    }
  };

  const handleWindowDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!activeDoc) return;
    const related = event.relatedTarget as Node | null;
    if (!event.currentTarget.contains(related)) {
      setIsWindowDragging(false);
    }
  };

  const handleWindowDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!activeDoc) return;
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      event.preventDefault();
      setIsWindowDragging(false);
      handleFilesSelected(event.dataTransfer.files);
    }
  };

  return (
    <div
      onDragOver={handleWindowDragOver}
      onDragLeave={handleWindowDragLeave}
      onDrop={handleWindowDrop}
      className="min-h-screen flex flex-col bg-canvas text-ink"
    >
      {/* Hidden multi-file PDF picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        onChange={handleFileInputChange}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />

      <TopBar
        hasDocuments={Boolean(activeDoc)}
        historyCount={history.length}
        isLoadingSample={isLoadingSample}
        onGoHome={handleGoHome}
        onOpenUpload={handleOpenUpload}
        onLoadSample={handleLoadSample}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenGuide={() => setIsGuideOpen(true)}
      />

      {/* Workspace drop overlay when dragging more PDFs over an open document */}
      {isWindowDragging && activeDoc && (
        <div className="fixed inset-0 z-40 bg-accent/10 backdrop-blur-[2px] border-4 border-dashed border-accent flex items-center justify-center pointer-events-none">
          <div className="bg-white rounded-xl border border-line shadow-lg px-8 py-6 text-center">
            <p className="text-lg font-semibold text-ink">Drop PDF files to add them</p>
            <p className="mt-1 text-sm text-ink-secondary">
              Your current document stays open in the sidebar.
            </p>
          </div>
        </div>
      )}

      {!activeDoc ? (
        <DropZoneHero
          isLoadingSample={isLoadingSample}
          isProcessingUpload={isProcessingUpload}
          onOpenUpload={handleOpenUpload}
          onFilesDropped={handleFilesSelected}
          onLoadSample={handleLoadSample}
          onOpenHistory={() => setIsHistoryOpen(true)}
          historyCount={history.length}
        />
      ) : (
        <main className="flex-1 flex flex-col lg:flex-row lg:h-[calc(100vh-4rem)] lg:overflow-hidden">
          <DocumentSidebar
            documents={documents}
            activeDocumentId={activeDoc.id}
            onSelectDocument={handleSelectDocument}
            onRemoveDocument={handleRemoveDocument}
            onOpenUpload={handleOpenUpload}
          />

          <PageGrid
            doc={activeDoc}
            thumbnails={thumbnailsByDoc[activeDoc.id] ?? {}}
            activePage={activePage}
            selectedPages={selectedPages}
            selectionMode={selectionMode}
            density={density}
            isBusy={isBusyAction}
            onSelectPage={setActivePage}
            onToggleMultiPage={handleToggleMultiPage}
            onSetSelectionMode={handleSetSelectionMode}
            onSetDensity={setDensity}
            onApplySelectedRange={handleApplySelectedRange}
            onSelectAll={() =>
              setSelectedPages(Array.from({ length: activeDoc.pageCount }, (_, i) => i + 1))
            }
            onClearSelection={() => setSelectedPages([])}
            onQuickSendPage={handleQuickSendPage}
          />

          <PageInspector
            doc={activeDoc}
            pdfProxy={activeProxy}
            activePage={activePage}
            selectedPages={selectedPages}
            selectionMode={selectionMode}
            singlePageSizeBytes={singlePageSizeBytes}
            canNativeShare={canNativeShare}
            isBusy={isBusyAction}
            onChangeActivePage={setActivePage}
            onRotatePage={handleRotatePage}
            onRenamePage={handleRenamePage}
            onExpandPreview={(p) => setPreviewPage(p)}
            onNativeShareSingle={handleNativeShareSingle}
            onDownloadSingle={handleDownloadSingle}
            onOpenEmailSingle={(p) => setEmailPage(p)}
            onWhatsAppSingle={handleWhatsAppSingle}
            onPrintSingle={handlePrintSingle}
            onDownloadZipSeparate={handleDownloadZipSeparate}
            onDownloadCombined={handleDownloadCombined}
            onNativeShareCombined={handleNativeShareCombined}
            onOpenBatchSendQueue={(pages) => {
              setBatchCompletedPages([]);
              setBatchQueuePages(pages);
            }}
          />
        </main>
      )}

      {/* Fullscreen Single-Page Preview Lightbox */}
      {activeDoc && previewPage !== null && (
        <PreviewModal
          doc={activeDoc}
          pdfProxy={activeProxy}
          pageNumber={previewPage}
          canNativeShare={canNativeShare}
          isBusy={isBusyAction}
          onClose={() => setPreviewPage(null)}
          onChangePage={(p) => {
            setPreviewPage(p);
            setActivePage(p);
          }}
          onRotatePage={handleRotatePage}
          onSendPage={handleNativeShareSingle}
          onDownloadPage={handleDownloadSingle}
          onPrintPage={handlePrintSingle}
        />
      )}

      {/* Email Single-Page Draft Dialog */}
      {activeDoc && emailPage !== null && (
        <EmailComposeModal
          sourceName={activeDoc.name}
          pageNumber={emailPage}
          outputFilename={getOutputFilename(activeDoc, emailPage)}
          sizeBytes={emailPage === activePage ? singlePageSizeBytes : null}
          onClose={() => setEmailPage(null)}
          onPrepareAndDownload={async () => {
            await handlePrepareEmailDownload(emailPage);
          }}
        />
      )}

      {/* Batch Send Individual Pages Queue */}
      {activeDoc && batchQueuePages !== null && (
        <BatchQueueModal
          doc={activeDoc}
          pages={batchQueuePages}
          thumbnails={thumbnailsByDoc[activeDoc.id] ?? {}}
          completedPages={batchCompletedPages}
          canNativeShare={canNativeShare}
          isBusy={isBusyAction}
          onClose={() => setBatchQueuePages(null)}
          onSendSinglePage={handleNativeShareSingle}
          onDownloadSinglePage={handleDownloadSingle}
        />
      )}

      {/* Sent History Slide-over */}
      {isHistoryOpen && (
        <HistoryDrawer
          entries={history}
          onClose={() => setIsHistoryOpen(false)}
          onClearHistory={() => {
            clearSentHistory();
            setHistory([]);
          }}
        />
      )}

      {/* How It Works Guide */}
      {isGuideOpen && <GuideModal onClose={() => setIsGuideOpen(false)} />}

      {/* Subtle Bottom-Right Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`px-4 py-3 rounded-lg shadow-lg border flex items-start gap-2.5 text-sm bg-white ${
                toast.tone === 'error'
                  ? 'border-red-200 text-red-900'
                  : toast.tone === 'success'
                  ? 'border-emerald-200 text-ink'
                  : 'border-line-strong text-ink'
              }`}
            >
              {toast.tone === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" aria-hidden="true" />
              ) : toast.tone === 'error' ? (
                <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" aria-hidden="true" />
              ) : (
                <Info className="w-4 h-4 text-accent mt-0.5 shrink-0" aria-hidden="true" />
              )}
              <span className="flex-1 text-xs leading-relaxed">{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="text-ink-muted hover:text-ink -mr-1 p-0.5"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
