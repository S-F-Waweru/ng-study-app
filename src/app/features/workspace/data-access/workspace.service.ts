import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { CreateWorkspaceRequest, UpdateWorkspaceRequest, Workspace } from './workspace.model';

@Injectable({ providedIn: 'root' })
export class WorkspaceService {
  private readonly api = inject(ApiService);
  private readonly base = '/workspaces';

  getAll() {
    return this.api.get<Workspace[]>(this.base);
  }

  getById(id: string) {
    return this.api.get<Workspace>(`${this.base}/${id}`);
  }

  create(request: CreateWorkspaceRequest) {
    return this.api.post<Workspace>(this.base, request);
  }

  update(id: string, request: UpdateWorkspaceRequest) {
    return this.api.put<void>(`${this.base}/${id}`, request);
  }

  delete(id: string) {
    return this.api.delete<void>(`${this.base}/${id}`);
  }
}
