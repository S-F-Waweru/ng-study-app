import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap, exhaustMap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { inject } from '@angular/core';
import { WorkspaceService } from './workspace.service';
import { CreateWorkspaceRequest, UpdateWorkspaceRequest, Workspace } from './workspace.model';
import { toast } from '@spartan-ng/brain/sonner';

interface WorkspaceState {
  workspaces: Workspace[];
  loading: boolean;
  error: string | null;
}

const initialState: WorkspaceState = { workspaces: [], loading: false, error: null };

/** Mirrors the server-side merge semantics locally (undefined/null = keep, "" = clear). */
function applyWorkspaceUpdate(workspace: Workspace, request: UpdateWorkspaceRequest): Workspace {
  return {
    ...workspace,
    name: request.name,
    description:
      request.description === undefined || request.description === null
        ? workspace.description
        : request.description.trim() || null,
    customInstructions:
      request.customInstructions === undefined || request.customInstructions === null
        ? workspace.customInstructions
        : request.customInstructions.trim() || null,
  };
}

export const WorkspaceStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(WorkspaceService)) => ({
    load: rxMethod<void>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap(() =>
          service.getAll().pipe(
            tapResponse({
              next: (workspaces) => patchState(store, { workspaces, loading: false }),
              error: (err: Error) => patchState(store, { error: err.message, loading: false }),
            }),
          ),
        ),
      ),
    ),

    create: rxMethod<CreateWorkspaceRequest>(
      pipe(
        exhaustMap((request) =>
          service.create(request).pipe(
            tapResponse({
              next: (workspace) =>{
                patchState(store, { workspaces: [workspace, ...store.workspaces()] });
                toast.success('Workspace created', { description: workspace.name });
              }
                ,
              error: (err: Error) => {
                patchState(store, { error: err.message });
                toast.error('Failed to Create workspace');
              },
            }),
          ),
        ),
      ),
    ),

    rename: rxMethod<{ id: string; name: string }>(
      pipe(
        switchMap(({ id, name }) =>
          service.update(id, { name }).pipe(
            tapResponse({
              next: () =>{
                patchState(store, {
                  workspaces: store.workspaces().map((w) => (w.id === id ? { ...w, name } : w)),
                });

                toast.success('Workspace renamed', { description: name });


              }
                ,
              error: (err: Error) => {
                patchState(store, { error: err.message });
                toast.error('Failed to rename workspace');
              },
            }),
          ),
        ),
      ),
    ),

    update: rxMethod<{ id: string; request: UpdateWorkspaceRequest }>(
      pipe(
        switchMap(({ id, request }) =>
          service.update(id, request).pipe(
            tapResponse({
              next: () => {
                patchState(store, {
                  workspaces: store.workspaces().map((w) =>
                    w.id === id ? applyWorkspaceUpdate(w, request) : w,
                  ),
                });
                toast.success('Workspace updated', { description: request.name });
              },
              error: (err: Error) => {
                patchState(store, { error: err.message });
                toast.error('Failed to update workspace', { description: err.message });
              },
            }),
          ),
        ),
      ),
    ),

    remove: rxMethod<string>(
      pipe(
        switchMap((id) =>
          service.delete(id).pipe(
            tapResponse({
              next: () =>{
                patchState(store, {
                  workspaces: store.workspaces().filter((w) => w.id !== id),
                });

                toast.success('Workspace deleted');





              }
                ,
              error: (err: Error) => {
                patchState(store, { error: err.message });
                toast.error('Failed to delete workspace');

              },
            }),
          ),
        ),
      ),
    ),
  })),
);
