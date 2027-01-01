import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { Scope, scopeToParams } from '../../../core/models/scope.model';
import { CreateScribbleRequest, Scribble, UpdateScribbleRequest } from './scribble.model';

@Injectable({ providedIn: 'root' })
export class ScribbleService {
  private readonly api = inject(ApiService);
  private readonly base = '/scribbles';

  getByScope(scope: Scope) {
    return this.api.get<Scribble[]>(this.base, scopeToParams(scope));
  }

  getById(id: string) {
    return this.api.get<Scribble>(`${this.base}/${id}`);
  }

  create(request: CreateScribbleRequest) {
    return this.api.post<Scribble>(this.base, request);
  }

  update(id: string, request: UpdateScribbleRequest) {
    return this.api.put<void>(`${this.base}/${id}`, request);
  }

  delete(id: string) {
    return this.api.delete<void>(`${this.base}/${id}`);
  }

  /**
   * Link a scribble to a note (composite PK `NoteId + ScribbleId`).
   * Linking the same pair twice violates the PK and fails with a 500 —
   * guard the UI so an already-linked note cannot be linked again.
   */
  link(scribbleId: string, noteId: string) {
    return this.api.post<void>(`${this.base}/${scribbleId}/link/${noteId}`, null);
  }

  unlink(scribbleId: string, noteId: string) {
    return this.api.delete<void>(`${this.base}/${scribbleId}/link/${noteId}`);
  }
}
