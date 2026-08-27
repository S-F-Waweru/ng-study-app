import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap, exhaustMap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { inject } from '@angular/core';
import { DocumentService } from './document.service';
import { Scope } from '../../../core/models/scope.model';
import { Document } from './document.model';

interface DocumentState {
  documents: Document[];
  loading: boolean;
  uploading: boolean;
  error: string | null;
}

const initialState: DocumentState = { documents: [], loading: false, uploading: false, error: null };

export const DocumentStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(DocumentService)) => ({
    loadByScope: rxMethod<Scope>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap(scope => service.getByScope(scope).pipe(
          tapResponse({
            next: documents => patchState(store, { documents, loading: false }),
            error: (err: Error) => patchState(store, { error: err.message, loading: false }),
          })
        ))
      )
    ),

    upload: rxMethod<{ scope: Scope; file: File }>(
      pipe(
        tap(() => patchState(store, { uploading: true, error: null })),
        exhaustMap(({ scope, file }) => service.upload(scope, file).pipe(
          tapResponse({
            next: document => patchState(store, {
              documents: [document, ...store.documents()],
              uploading: false,
            }),
            error: (err: Error) => patchState(store, { error: err.message, uploading: false }),
          })
        ))
      )
    ),

    remove: rxMethod<string>(
      pipe(
        switchMap(id => service.delete(id).pipe(
          tapResponse({
            next: () => patchState(store, { documents: store.documents().filter(d => d.id !== id) }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    // getcontent: rxMethod<string>(
    //     switchMap((id) =>
    //       service.(id).pipe(
    //         tapResponse({
    //           next: (todos) => this.todos.set(todos),
    //           error: console.error,
    //         })
    //       )
    //     )
    //   );
  }))
);
