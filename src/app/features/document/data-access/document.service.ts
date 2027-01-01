import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { Scope, scopeToParams } from '../../../core/models/scope.model';
import { Document } from './document.model';
import { environment } from '../../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class DocumentService {
  private readonly api = inject(ApiService);
  private readonly http = inject(HttpClient);
  private readonly base = '/documents';

  getByScope(scope: Scope) {
    return this.api.get<Document[]>(this.base, scopeToParams(scope));
  }

  upload(scope: Scope, file: File) {
    const formData = new FormData();
    formData.append('scopeId', scope.scopeId);
    formData.append('scopeType', scope.scopeType);
    formData.append('file', file);
    return this.api.postForm<Document>(`${this.base}/upload`, formData);
  }

  /**
   * Raw file URL for previews/downloads. This endpoint returns the file stream
   * directly (with Content-Type/Content-Disposition), not the ApiResponse envelope,
   * so it bypasses ApiService. It needs the bearer token, which the browser does not send for
   * plain URLs (img src, links, window.open) — use getContent() and an object URL for those.
   */
  getContentUrl(id: string) {
    return `${environment.apiUrl}${this.base}/${id}/content`;
  }

  getContent(id: string) {
    return this.http.get(this.getContentUrl(id), { responseType: 'blob' });
  }

  delete(id: string) {
    return this.api.delete<void>(`${this.base}/${id}`);
  }
}
