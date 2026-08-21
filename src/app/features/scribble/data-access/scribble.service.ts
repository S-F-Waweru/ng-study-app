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

  create(request: CreateScribbleRequest) {
    return this.api.post<Scribble>(this.base, request);
  }

  update(id: string, request: UpdateScribbleRequest) {
    return this.api.put<void>(`${this.base}/${id}`, request);
  }

  delete(id: string) {
    return this.api.delete<void>(`${this.base}/${id}`);
  }
}
