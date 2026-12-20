export interface PageDimension {
  pageNumber: number;
  widthPt: number;
  heightPt: number;
  nativeRotation: number;
}

export interface UploadedPdf {
  id: string;
  name: string;
  sizeBytes: number;
  pageCount: number;
  bytes: Uint8Array;
  dimensions: PageDimension[];
  uploadedAt: number;
  isSample?: boolean;
  /** Per-page rotation offset in degrees (0, 90, 180, 270) */
  rotations: Record<number, number>;
  /** Optional custom filenames by page number */
  customNames: Record<number, string>;
}

export type ShareMethod = 'share-sheet' | 'download' | 'email' | 'whatsapp' | 'zip' | 'combined' | 'print';

export interface SentHistoryEntry {
  id: string;
  outputFilename: string;
  sourceName: string;
  pagesLabel: string;
  pageCount: number;
  sizeBytes: number;
  method: ShareMethod;
  timestamp: number;
}

export type ToastTone = 'info' | 'success' | 'error';

export interface ToastMessage {
  id: string;
  message: string;
  tone: ToastTone;
}

export type SelectionMode = 'single' | 'multi';
export type GridDensity = 'standard' | 'compact';
