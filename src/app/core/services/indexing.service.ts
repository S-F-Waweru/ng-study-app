import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';

/** `sourceType` is case-insensitive server-side; lowercase is the documented form. */
export type IndexSourceType = 'document' | 'note' | 'scribble';

/** Both endpoints answer `{ "queued": n }` — 0 when there was nothing to queue. */
export interface ReindexResult {
  queued: number;
}

@Injectable({ providedIn: 'root' })
export class IndexingService {
  private readonly api = inject(ApiService);
  private readonly base = '/indexing';

  /** Queue a background re-index for one source (useful after changing the embedding model). */
  reindex(sourceType: IndexSourceType, sourceId: string) {
    return this.api.post<ReindexResult>(`${this.base}/reindex/${sourceType}/${sourceId}`, {});
  }

  /** Queue up to 500 sources whose chunks came from an older pipeline version. */
  reindexStale() {
    return this.api.post<ReindexResult>(`${this.base}/reindex`, {});
  }
}
