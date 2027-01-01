import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { concatMap, pipe, switchMap, tap, exhaustMap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { inject } from '@angular/core';
import { NoteService } from './note.service';
import { Scope } from '../../../core/models/scope.model';
import { CreateNoteRequest, Note, UpdateNoteRequest } from './note.model';

interface NoteState {
  notes: Note[];
  loading: boolean;
  error: string | null;
}

const initialState: NoteState = { notes: [], loading: false, error: null };

export const NoteStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(NoteService)) => ({
    loadByScope: rxMethod<Scope>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap(scope => service.getByScope(scope).pipe(
          tapResponse({
            next: notes => patchState(store, { notes, loading: false }),
            error: (err: Error) => patchState(store, { error: err.message, loading: false }),
          })
        ))
      )
    ),

    create: rxMethod<CreateNoteRequest>(
      pipe(
        exhaustMap(request => service.create(request).pipe(
          tapResponse({
            next: note => patchState(store, { notes: [note, ...store.notes()] }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    update: rxMethod<{ id: string; request: UpdateNoteRequest }>(
      pipe(
        concatMap(({ id, request }) => service.update(id, request).pipe(
          tapResponse({
            next: () => patchState(store, {
              notes: store.notes().map(n =>
                n.id === id ? { ...n, ...request, updatedAt: new Date().toISOString() } : n
              ),
            }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    remove: rxMethod<string>(
      pipe(
        switchMap(id => service.delete(id).pipe(
          tapResponse({
            next: () => patchState(store, { notes: store.notes().filter(n => n.id !== id) }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),
  }))
);
