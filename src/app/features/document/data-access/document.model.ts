import { ScopeType } from '../../../core/models/scope.model';

/** Mirrors the backend `IndexStatus` enum — casing is deliberate. */
export type IndexStatus = 'Pending' | 'Extracting' | 'Indexed' | 'Unchanged' | 'Skipped' | 'Failed';

export interface Document {
  id: string;
  scopeId: string;
  scopeType: ScopeType;
  filename: string;
  createdAt: string;
  /** MIME type reported by the backend, e.g. "application/pdf". */
  contentType: string | null;
  /** Indexing pipeline state — the upload UI polls this until it becomes terminal. */
  indexStatus: IndexStatus;
  /** Searchable chunks produced from this file. */
  chunkCount: number;
  pageCount: number | null;
  /** Set when `indexStatus` is "Failed" — never parse it, just show it. */
  extractionError: string | null;
  indexedAt: string | null;
}

/** Statuses after which polling can stop. */
export const TERMINAL_INDEX_STATUSES: readonly IndexStatus[] = ['Indexed', 'Unchanged', 'Skipped', 'Failed'];

export function isIndexTerminal(status: IndexStatus): boolean {
  return TERMINAL_INDEX_STATUSES.includes(status);
}

export const INDEX_STATUS_LABELS: Record<IndexStatus, string> = {
  Pending: 'Queued',
  Extracting: 'Extracting…',
  Indexed: 'Indexed',
  Unchanged: 'Up to date',
  Skipped: 'No readable text',
  Failed: 'Indexing failed',
};

/** Poll every 2.5 s for up to an hour (a scanned book takes a while), then stop spinning (§5.4). */
export const INDEX_POLL_INTERVAL_MS = 2500;
export const INDEX_POLL_MAX_TRIES = 1440;
