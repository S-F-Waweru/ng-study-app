import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { Scope, scopeToParams } from '../../../core/models/scope.model';
import { CreateNoteRequest, Note, UpdateNoteRequest } from './note.model';

@Injectable({ providedIn: 'root' })
export class NoteService {
  private readonly api = inject(ApiService);
  private readonly base = '/notes';

  getByScope(scope: Scope) {
    return this.api.get<Note[]>(this.base, scopeToParams(scope));
  }

  getById(id: string) {
    return this.api.get<Note>(`${this.base}/${id}`);
  }

  create(request: CreateNoteRequest) {
    return this.api.post<Note>(this.base, request);
  }

  update(id: string, request: UpdateNoteRequest) {
    return this.api.put<void>(`${this.base}/${id}`, request);
  }

  delete(id: string) {
    return this.api.delete<void>(`${this.base}/${id}`);
  }
}
