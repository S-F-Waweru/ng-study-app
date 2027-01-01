import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { CreateFolderRequest, Folder, UpdateFolderRequest } from './folder.model';

@Injectable({ providedIn: 'root' })
export class FolderService {
  private readonly api = inject(ApiService);
  private readonly base = '/folders';

  getChildren(workspaceId: string, parentFolderId: string | null) {
    const params: Record<string, string> = { workspaceId };
    if (parentFolderId) params['parentFolderId'] = parentFolderId;
    return this.api.get<Folder[]>(this.base, params);
  }

  getById(id: string) {
    return this.api.get<Folder>(`${this.base}/${id}`);
  }

  /** Flat list of GUIDs: the folder itself + every descendant (backend §3.4). */
  getDescendants(id: string) {
    return this.api.get<string[]>(`${this.base}/${id}/descendants`);
  }

  create(request: CreateFolderRequest) {
    return this.api.post<Folder>(this.base, request);
  }

  update(id: string, request: UpdateFolderRequest) {
    return this.api.put<void>(`${this.base}/${id}`, request);
  }

  delete(id: string) {
    return this.api.delete<void>(`${this.base}/${id}`);
  }
}
