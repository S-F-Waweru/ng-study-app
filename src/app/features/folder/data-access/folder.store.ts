import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, exhaustMap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { inject } from '@angular/core';
import { toast } from '@spartan-ng/brain/sonner';
import { FolderService } from './folder.service';
import { CreateFolderRequest, Folder, UpdateFolderRequest } from './folder.model';

interface FolderState {
  childrenByKey: Record<string, Folder[]>;
  loadingKeys: Record<string, boolean>;
  error: string | null;
}

const initialState: FolderState = { childrenByKey: {}, loadingKeys: {}, error: null };

function keyFor(workspaceId: string, parentFolderId: string | null) {
  return `${workspaceId}:${parentFolderId ?? 'root'}`;
}

export const FolderStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(FolderService)) => ({
    loadChildren: rxMethod<{ workspaceId: string; parentFolderId: string | null }>(
      pipe(
        switchMap(({ workspaceId, parentFolderId }) => {
          const key = keyFor(workspaceId, parentFolderId);
          patchState(store, { loadingKeys: { ...store.loadingKeys(), [key]: true } });
          return service.getChildren(workspaceId, parentFolderId).pipe(
            tapResponse({
              next: children => patchState(store, {
                childrenByKey: { ...store.childrenByKey(), [key]: children },
                loadingKeys: { ...store.loadingKeys(), [key]: false },
              }),
              error: (err: Error) => patchState(store, { error: err.message }),
            })
          );
        })
      )
    ),

    create: rxMethod<CreateFolderRequest>(
      pipe(
        exhaustMap(request => service.create(request).pipe(
          tapResponse({
            next: folder => {
              const key = keyFor(folder.workspaceId, folder.parentFolderId);
              const existing = store.childrenByKey()[key] ?? [];
              patchState(store, { childrenByKey: { ...store.childrenByKey(), [key]: [...existing, folder] } });
            },
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    rename: rxMethod<{ folder: Folder; name: string }>(
      pipe(
        switchMap(({ folder, name }) => service.update(folder.id, { name }).pipe(
          tapResponse({
            next: () => {
              const key = keyFor(folder.workspaceId, folder.parentFolderId);
              const updated = (store.childrenByKey()[key] ?? []).map(f =>
                f.id === folder.id ? { ...f, name } : f
              );
              patchState(store, { childrenByKey: { ...store.childrenByKey(), [key]: updated } });
            },
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    remove: rxMethod<Folder>(
      pipe(
        switchMap(folder => service.delete(folder.id).pipe(
          tapResponse({
            next: () => {
              const key = keyFor(folder.workspaceId, folder.parentFolderId);
              const remaining = (store.childrenByKey()[key] ?? []).filter(f => f.id !== folder.id);
              patchState(store, { childrenByKey: { ...store.childrenByKey(), [key]: remaining } });
            },
            error: (err: Error) => {
              patchState(store, { error: err.message });
              // 500 when the folder still has sub-folders (Restrict FK)
              toast.error('Failed to delete folder', { description: err.message });
            },
          })
        ))
      )
    ),

    childrenFor(workspaceId: string, parentFolderId: string | null) {
      return store.childrenByKey()[keyFor(workspaceId, parentFolderId)] ?? [];
    },

    isLoading(workspaceId: string, parentFolderId: string | null) {
      return store.loadingKeys()[keyFor(workspaceId, parentFolderId)] ?? false;
    },
  }))
);
