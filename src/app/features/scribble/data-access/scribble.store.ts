import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { concatMap, pipe, switchMap, tap, exhaustMap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { inject } from '@angular/core';
import { ScribbleService } from './scribble.service';
import { Scope } from '../../../core/models/scope.model';
import { CreateScribbleRequest, Scribble, UpdateScribbleRequest } from './scribble.model';

interface ScribbleState {
  scribbles: Scribble[];
  loading: boolean;
  error: string | null;
}

const initialState: ScribbleState = { scribbles: [], loading: false, error: null };

export const ScribbleStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(ScribbleService)) => ({
    loadByScope: rxMethod<Scope>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap(scope => service.getByScope(scope).pipe(
          tapResponse({
            next: scribbles => patchState(store, { scribbles, loading: false }),
            error: (err: Error) => patchState(store, { error: err.message, loading: false }),
          })
        ))
      )
    ),

    create: rxMethod<CreateScribbleRequest>(
      pipe(
        exhaustMap(request => service.create(request).pipe(
          tapResponse({
            next: scribble => patchState(store, { scribbles: [scribble, ...store.scribbles()] }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    updateCanvas: rxMethod<{ id: string; title: string; canvasData: string }>(
      pipe(
        concatMap(({ id, title, canvasData }) => service.update(id, { title, canvasData }).pipe(
          tapResponse({
            next: () => patchState(store, {
              scribbles: store.scribbles().map(s =>
                s.id === id ? { ...s, title, canvasData, updatedAt: new Date().toISOString() } : s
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
            next: () => patchState(store, { scribbles: store.scribbles().filter(s => s.id !== id) }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),
  }))
);
