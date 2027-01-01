import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, Subject, exhaustMap, finalize, pipe, switchMap, take, takeUntil, takeWhile, tap, timer } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { inject } from '@angular/core';
import { DocumentService } from './document.service';
import { Scope } from '../../../core/models/scope.model';
import {
  Document,
  INDEX_POLL_INTERVAL_MS,
  INDEX_POLL_MAX_TRIES,
  isIndexTerminal,
} from './document.model';

interface DocumentState {
  documents: Document[];
  /** Scope the list belongs to — polling must never clobber another scope's list. */
  scope: Scope | null;
  /** Bumped on every scope load; in-flight polls from an older scope stop themselves. */
  scopeToken: number;
  /** True while at least one index poll is running. */
  polling: boolean;
  loading: boolean;
  uploading: boolean;
  error: string | null;
}

const initialState: DocumentState = {
  documents: [],
  scope: null,
  scopeToken: 0,
  polling: false,
  loading: false,
  uploading: false,
  error: null,
};

export const DocumentStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(DocumentService)) => {
    /**
     * Scope token sequence. Deliberately a plain variable, not a read of
     * `scopeToken` state: reading the signal and then writing it in the same
     * call makes any caller inside an `effect` re-trigger itself forever — the
     * write notifies the effect that just read it — freezing the tab.
     */
    let nextScopeToken = 0;

    /**
     * True while the documents panel is on screen. The queue watch may only hit
     * the API then — leaving the tab used to keep polling in the background.
     */
    let watching = false;

    /** Cancels the in-flight watch — fired when the panel unmounts or the tab hides. */
    const stopPoll$ = new Subject<void>();

    /** Something queued is the only reason to keep polling. */
    const hasQueuedDocuments = () =>
      store.documents().some(document => !isIndexTerminal(document.indexStatus));

    /**
     * Polls the scope list until every document leaves Pending/Extracting, the
     * scope changes, the panel closes, or the attempt cap is reached. The list
     * response is the source of truth — the API has no per-document status route.
     */
    const pollIndexStatus = rxMethod<{ scope: Scope; token: number; id?: string }>(
      pipe(
        switchMap(({ scope, token, id }) => {
          const isCurrent = () => store.scopeToken() === token;
          if (!isCurrent()) return EMPTY;

          patchState(store, { polling: true });
          return timer(INDEX_POLL_INTERVAL_MS, INDEX_POLL_INTERVAL_MS).pipe(
            take(INDEX_POLL_MAX_TRIES),
            takeUntil(stopPoll$),
            takeWhile(isCurrent),
            exhaustMap(() => service.getByScope(scope)),
            tap(documents => {
              if (isCurrent()) patchState(store, { documents });
            }),
            takeWhile(
              documents =>
                documents.some(
                  document => (id ? document.id === id : true) && !isIndexTerminal(document.indexStatus),
                ),
              true,
            ),
            finalize(() => patchState(store, { polling: false })),
          );
        }),
      ),
    );

    /** Starts the watch only when the panel is on screen and something is queued. */
    const watchQueue = (scope: Scope) => {
      if (!watching || store.polling() || !hasQueuedDocuments()) return;
      pollIndexStatus({ scope, token: store.scopeToken() });
    };

    const loadByScope = rxMethod<Scope>(
      pipe(
        switchMap(scope => {
          stopPoll$.next(); // the previous scope's watch must not outlive this load
          const token = ++nextScopeToken;
          patchState(store, { scope, scopeToken: token, loading: true, error: null });
          return service.getByScope(scope).pipe(
            tapResponse({
              next: documents => {
                if (store.scopeToken() !== token) return; // a newer scope took over
                patchState(store, { documents, loading: false });
                // documents left processing by an earlier visit keep their spinner honest
                if (documents.some(document => !isIndexTerminal(document.indexStatus))) {
                  watchQueue(scope);
                }
              },
              error: (err: Error) => patchState(store, { error: err.message, loading: false }),
            }),
          );
        }),
      ),
    );

    return {
      loadByScope,

      /**
       * Called by the documents panel on mount and whenever the browser tab is
       * visible again. Re-visiting the same scope resumes the watch instead of
       * re-fetching the list, so tab switches cost no requests.
       */
      beginWatching(scope: Scope) {
        watching = true;
        const current = store.scope();
        const sameScope = current?.scopeId === scope.scopeId && current?.scopeType === scope.scopeType;
        if (sameScope && !store.error()) {
          watchQueue(scope);
          return;
        }
        loadByScope(scope);
      },

      /** Called when the panel unmounts or the tab hides — stops every pending poll. */
      endWatching() {
        watching = false;
        stopPoll$.next();
      },

      upload: rxMethod<{ scope: Scope; file: File }>(
        pipe(
          tap(() => patchState(store, { uploading: true, error: null })),
          exhaustMap(({ scope, file }) =>
            service.upload(scope, file).pipe(
              tapResponse({
                next: document => {
                  const current = store.scope();
                  const sameScope = current?.scopeId === scope.scopeId && current?.scopeType === scope.scopeType;
                  patchState(store, {
                    uploading: false,
                    documents: sameScope ? [document, ...store.documents()] : store.documents(),
                  });
                  // the upload responds with indexStatus "Pending" — watch it until terminal
                  if (sameScope && !isIndexTerminal(document.indexStatus)) {
                    watchQueue(scope);
                  }
                },
                error: (err: Error) => patchState(store, { error: err.message, uploading: false }),
              }),
            ),
          ),
        ),
      ),

      /** Panel-triggered re-index: watch that document until it leaves the queue. */
      watchDocument(scope: Scope, id: string) {
        pollIndexStatus({ scope, token: store.scopeToken(), id });
      },

      remove: rxMethod<string>(
        pipe(
          switchMap(id =>
            service.delete(id).pipe(
              tapResponse({
                next: () => patchState(store, { documents: store.documents().filter(d => d.id !== id) }),
                error: (err: Error) => patchState(store, { error: err.message }),
              }),
            ),
          ),
        ),
      ),

      /** Optimistically show a queued re-index triggered from the maintenance endpoint. */
      markPending(id: string) {
        patchState(store, {
          documents: store.documents().map(document =>
            document.id === id ? { ...document, indexStatus: 'Pending', extractionError: null } : document,
          ),
        });
      },
    };
  }),
);
