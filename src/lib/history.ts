import type { SentHistoryEntry, ShareMethod } from '../types/pdf';

const STORAGE_KEY = 'pagesend_sent_history_v1';
const MAX_ENTRIES = 60;

export function loadSentHistory(): SentHistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

export function appendSentHistory(
  entry: Omit<SentHistoryEntry, 'id' | 'timestamp'>
): SentHistoryEntry[] {
  const existing = loadSentHistory();
  const next: SentHistoryEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: Date.now(),
  };
  const updated = [next, ...existing].slice(0, MAX_ENTRIES);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors cleanly
  }
  return updated;
}

export function clearSentHistory(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function methodLabel(method: ShareMethod): string {
  switch (method) {
    case 'share-sheet':
      return 'Shared via device';
    case 'download':
      return 'Downloaded PDF';
    case 'email':
      return 'Prepared for email';
    case 'whatsapp':
      return 'Prepared for WhatsApp';
    case 'zip':
      return 'Downloaded ZIP';
    case 'combined':
      return 'Combined PDF';
    case 'print':
      return 'Sent to printer';
  }
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.round((Date.now() - timestamp) / 1000);
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const date = new Date(timestamp);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
