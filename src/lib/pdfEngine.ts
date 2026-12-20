import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument, degrees } from 'pdf-lib';
import JSZip from 'jszip';
import type { PageDimension } from '../types/pdf';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export type PdfJsDocument = pdfjsLib.PDFDocumentProxy;

/**
 * Loads a pdf.js document proxy from raw bytes.
 * Always passes a cloned copy because pdf.js transfers/detaches buffers in the worker.
 */
export async function openPdfProxy(bytes: Uint8Array): Promise<PdfJsDocument> {
  const loadingTask = pdfjsLib.getDocument({
    data: bytes.slice(),
    useSystemFonts: true,
  });
  return loadingTask.promise;
}

/**
 * Inspects page dimensions and native rotation via pdf-lib without mutating source bytes.
 */
export async function inspectPdfBytes(bytes: Uint8Array): Promise<{
  pageCount: number;
  dimensions: PageDimension[];
}> {
  const doc = await PDFDocument.load(bytes.slice(), { ignoreEncryption: false });
  const pages = doc.getPages();
  const dimensions: PageDimension[] = pages.map((page, index) => {
    const { width, height } = page.getSize();
    const nativeRotation = page.getRotation().angle % 360;
    return {
      pageNumber: index + 1,
      widthPt: width,
      heightPt: height,
      nativeRotation,
    };
  });
  return { pageCount: pages.length, dimensions };
}

/**
 * Renders a crisp thumbnail data URL for a single PDF page.
 */
export async function renderPageThumbnail(
  pdfDoc: PdfJsDocument,
  pageNumber: number,
  targetWidth = 300,
  extraRotation = 0
): Promise<string> {
  const page = await pdfDoc.getPage(pageNumber);
  const baseRotation = (page.rotate + extraRotation + 360) % 360;
  const unscaledViewport = page.getViewport({ scale: 1, rotation: baseRotation });
  const scale = targetWidth / unscaledViewport.width;
  const viewport = page.getViewport({ scale, rotation: baseRotation });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Could not initialize canvas context for PDF thumbnail.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvas,
    viewport,
  }).promise;

  const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
  canvas.width = 0;
  canvas.height = 0;
  return dataUrl;
}

/**
 * Renders a high-resolution preview of a page onto a target canvas element.
 * Returns a cancellable pdf.js render task.
 */
export async function renderPageToCanvas(
  pdfDoc: PdfJsDocument,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  targetWidth: number,
  extraRotation = 0
): Promise<pdfjsLib.RenderTask> {
  const page = await pdfDoc.getPage(pageNumber);
  const baseRotation = (page.rotate + extraRotation + 360) % 360;
  const unscaledViewport = page.getViewport({ scale: 1, rotation: baseRotation });
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssScale = Math.max(0.25, targetWidth / unscaledViewport.width);
  const renderViewport = page.getViewport({ scale: cssScale * dpr, rotation: baseRotation });

  canvas.width = Math.max(1, Math.round(renderViewport.width));
  canvas.height = Math.max(1, Math.round(renderViewport.height));
  canvas.style.width = `${Math.round(renderViewport.width / dpr)}px`;
  canvas.style.height = `${Math.round(renderViewport.height / dpr)}px`;

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Could not initialize canvas context for preview.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  return page.render({
    canvas,
    viewport: renderViewport,
  });
}

/**
 * Losslessly extracts a single page as a standalone vector-quality PDF.
 */
export async function extractSinglePagePdf(
  sourceBytes: Uint8Array,
  pageNumber: number,
  extraRotation = 0
): Promise<Uint8Array> {
  const srcDoc = await PDFDocument.load(sourceBytes.slice());
  const outDoc = await PDFDocument.create();
  const [copiedPage] = await outDoc.copyPages(srcDoc, [pageNumber - 1]);

  if (extraRotation % 360 !== 0) {
    const currentAngle = copiedPage.getRotation().angle;
    copiedPage.setRotation(degrees((currentAngle + extraRotation + 360) % 360));
  }

  outDoc.addPage(copiedPage);
  return outDoc.save();
}

/**
 * Losslessly extracts multiple pages into a single combined PDF preserving order.
 */
export async function extractMultiPagePdf(
  sourceBytes: Uint8Array,
  pageNumbers: number[],
  rotations: Record<number, number> = {}
): Promise<Uint8Array> {
  const srcDoc = await PDFDocument.load(sourceBytes.slice());
  const outDoc = await PDFDocument.create();
  const zeroBased = pageNumbers.map((n) => n - 1);
  const copiedPages = await outDoc.copyPages(srcDoc, zeroBased);

  copiedPages.forEach((copiedPage, idx) => {
    const pageNum = pageNumbers[idx];
    const extra = rotations[pageNum] ?? 0;
    if (extra % 360 !== 0) {
      const currentAngle = copiedPage.getRotation().angle;
      copiedPage.setRotation(degrees((currentAngle + extra + 360) % 360));
    }
    outDoc.addPage(copiedPage);
  });

  return outDoc.save();
}

/**
 * Creates a ZIP archive where every selected page is its own individual 1-page PDF file.
 */
export async function createSinglePagesZip(
  sourceBytes: Uint8Array,
  sourceBaseName: string,
  pageNumbers: number[],
  rotations: Record<number, number> = {},
  customNames: Record<number, string> = {}
): Promise<Blob> {
  const zip = new JSZip();
  const srcDoc = await PDFDocument.load(sourceBytes.slice());
  const cleanBase = sanitizeBaseName(sourceBaseName);
  const padLen = String(srcDoc.getPageCount()).length;

  for (const pageNum of pageNumbers) {
    const outDoc = await PDFDocument.create();
    const [copiedPage] = await outDoc.copyPages(srcDoc, [pageNum - 1]);
    const extra = rotations[pageNum] ?? 0;
    if (extra % 360 !== 0) {
      const currentAngle = copiedPage.getRotation().angle;
      copiedPage.setRotation(degrees((currentAngle + extra + 360) % 360));
    }
    outDoc.addPage(copiedPage);
    const pdfBytes = await outDoc.save();
    const custom = customNames[pageNum]?.trim();
    const fileName = custom
      ? ensurePdfExtension(custom)
      : `${cleanBase}-page-${String(pageNum).padStart(padLen, '0')}.pdf`;
    zip.file(fileName, pdfBytes);
  }

  return zip.generateAsync({ type: 'blob' });
}

export function pdfBytesToBlob(bytes: Uint8Array): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type: 'application/pdf' });
}

export function pdfBytesToFile(bytes: Uint8Array, filename: string): File {
  const blob = pdfBytesToBlob(bytes);
  return new File([blob], ensurePdfExtension(filename), { type: 'application/pdf' });
}

export function canSharePdfFiles(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return false;
  }
  if (typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    const testFile = new File([new Uint8Array([37, 80, 68, 70])], 'test.pdf', {
      type: 'application/pdf',
    });
    return navigator.canShare({ files: [testFile] });
  } catch {
    return false;
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Triggers the browser print dialog for extracted PDF bytes using a hidden iframe.
 * Avoids window.open() so it works cleanly in embedded sandboxes.
 */
export function printPdfBytes(bytes: Uint8Array): void {
  const blob = pdfBytesToBlob(bytes);
  const url = URL.createObjectURL(blob);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.src = url;

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
      URL.revokeObjectURL(url);
    }, 60000);
  };

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      // Fallback: download if print blocked by browser sandbox
      downloadBlob(blob, 'document-page.pdf');
    }
    cleanup();
  };

  document.body.appendChild(iframe);
}

export function sanitizeBaseName(filename: string): string {
  return filename
    .replace(/\.pdf$/i, '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'document';
}

export function ensurePdfExtension(filename: string): string {
  const trimmed = filename.trim();
  if (!trimmed) return 'page.pdf';
  return /\.pdf$/i.test(trimmed) ? trimmed : `${trimmed}.pdf`;
}

export function defaultSinglePageFilename(sourceName: string, pageNumber: number): string {
  return `${sanitizeBaseName(sourceName)}-page-${pageNumber}.pdf`;
}

export function defaultMultiPageFilename(sourceName: string, pages: number[]): string {
  const sorted = [...pages].sort((a, b) => a - b);
  if (sorted.length === 1) return defaultSinglePageFilename(sourceName, sorted[0]);
  const compact = formatPageRangeCompact(sorted).replace(/\s+/g, '');
  const label = compact.length > 24 ? `${sorted.length}-pages` : `pages-${compact}`;
  return `${sanitizeBaseName(sourceName)}-${label}.pdf`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb < 100 ? 1 : 0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

/**
 * Converts PDF points to a human-readable paper size label (mm & standard name).
 */
export function formatPaperSize(widthPt: number, heightPt: number, rotation = 0): string {
  const rotated = Math.abs(rotation) % 180 === 90;
  const wPt = rotated ? heightPt : widthPt;
  const hPt = rotated ? widthPt : heightPt;
  const wMm = Math.round((wPt / 72) * 25.4);
  const hMm = Math.round((hPt / 72) * 25.4);

  const minSide = Math.min(wMm, hMm);
  const maxSide = Math.max(wMm, hMm);
  const orientation = wMm > hMm ? 'Landscape' : 'Portrait';

  let name = '';
  if (Math.abs(minSide - 210) <= 3 && Math.abs(maxSide - 297) <= 3) name = 'A4';
  else if (Math.abs(minSide - 216) <= 3 && Math.abs(maxSide - 279) <= 3) name = 'Letter';
  else if (Math.abs(minSide - 216) <= 3 && Math.abs(maxSide - 356) <= 3) name = 'Legal';
  else if (Math.abs(minSide - 297) <= 3 && Math.abs(maxSide - 420) <= 3) name = 'A3';
  else if (Math.abs(minSide - 148) <= 3 && Math.abs(maxSide - 210) <= 3) name = 'A5';

  return name ? `${name} ${orientation} (${wMm} × ${hMm} mm)` : `${wMm} × ${hMm} mm`;
}

/**
 * Parses human page selection strings like "5", "1, 3, 5-8" into sorted unique page numbers.
 */
export function parsePageRange(input: string, maxPages: number): number[] {
  const cleaned = input.trim();
  if (!cleaned) return [];
  const result = new Set<number>();
  const parts = cleaned.split(/[,\s]+/);

  for (const part of parts) {
    if (!part) continue;
    const rangeMatch = /^(\d+)-(\d+)$/.exec(part);
    if (rangeMatch) {
      let start = Number(rangeMatch[1]);
      let end = Number(rangeMatch[2]);
      if (start > end) [start, end] = [end, start];
      for (let i = Math.max(1, start); i <= Math.min(maxPages, end); i++) {
        result.add(i);
      }
      continue;
    }
    const singleMatch = /^(\d+)$/.exec(part);
    if (singleMatch) {
      const n = Number(singleMatch[1]);
      if (n >= 1 && n <= maxPages) result.add(n);
    }
  }

  return Array.from(result).sort((a, b) => a - b);
}

/**
 * Formats [1,2,3,5,8,9] into "1–3, 5, 8–9"
 */
export function formatPageRangeCompact(pages: number[]): string {
  if (pages.length === 0) return '';
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  const segments: string[] = [];
  let start = sorted[0];
  let end = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === end + 1) {
      end = sorted[i];
    } else {
      segments.push(start === end ? `${start}` : `${start}-${end}`);
      start = sorted[i];
      end = sorted[i];
    }
  }
  segments.push(start === end ? `${start}` : `${start}-${end}`);
  return segments.join(', ');
}
