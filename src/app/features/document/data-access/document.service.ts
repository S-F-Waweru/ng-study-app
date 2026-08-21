import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { Scope, scopeToParams } from '../../../core/models/scope.model';
import { Document } from './document.model';

@Injectable({ providedIn: 'root' })
export class DocumentService {
  private readonly api = inject(ApiService);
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

  delete(id: string) {
    return this.api.delete<void>(`${this.base}/${id}`);
  }
}
