import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap, exhaustMap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { inject } from '@angular/core';
import { ChatService } from './chat.service';
import { ChatMessage, ChatSession, CreateChatSessionRequest } from './chat.model';
import { Scope } from '../../../core/models/scope.model';

interface ChatState {
  session: ChatSession | null;
  messages: ChatMessage[];
  loadingHistory: boolean;
  sending: boolean;
  error: string | null;
}

const initialState: ChatState = {
  session: null,
  messages: [],
  loadingHistory: false,
  sending: false,
  error: null,
};

export const ChatStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(ChatService)) => ({
    startSession: rxMethod<CreateChatSessionRequest>(
      pipe(
        tap(() => patchState(store, { messages: [], error: null })),
        exhaustMap((request) =>
          service.createSession(request).pipe(
            tapResponse({
              next: (session) => patchState(store, { session }),
              error: (err: Error) => patchState(store, { error: err.message }),
            }),
          ),
        ),
      ),
    ),

    loadHistory: rxMethod<string>(
      pipe(
        tap(() => patchState(store, { loadingHistory: true })),
        switchMap((sessionId) =>
          service.getHistory(sessionId).pipe(
            tapResponse({
              next: (messages) => patchState(store, { messages, loadingHistory: false }),
              error: (err: Error) =>
                patchState(store, { error: err.message, loadingHistory: false }),
            }),
          ),
        ),
      ),
    ),

    sendMessage: rxMethod<string>(
      pipe(
        tap((content) => {
          const session = store.session();
          if (!session) return;
          // optimistic append of the user's own message — don't wait for the round trip to show it
          const optimisticUserMessage: ChatMessage = {
            id: crypto.randomUUID(),
            role: 'user',
            content,
            retrievedChunkIds: [],
            createdAt: new Date().toISOString(),
          };
          patchState(store, {
            messages: [...store.messages(), optimisticUserMessage],
            sending: true,
            error: null,
          });
        }),
        exhaustMap((content) => {
          const session = store.session();
          if (!session) return [];
          return service.sendMessage(session.id, { content }).pipe(
            tapResponse({
              next: (assistantMessage) =>
                patchState(store, {
                  messages: [...store.messages(), assistantMessage],
                  sending: false,
                }),
              error: (err: Error) => patchState(store, { error: err.message, sending: false }),
            }),
          );
        }),
      ),
    ),

    resumeOrStart: rxMethod<Scope>(
      pipe(
        tap(() => patchState(store, { messages: [], error: null })),
        switchMap(scope => service.getSessions(scope).pipe(
          switchMap(sessions => {
            if (sessions.length > 0) {
              // most recent first — resume it
              const latest = [...sessions].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
              patchState(store, { session: latest });
              return service.getHistory(latest.id);
            }
            // no existing session — start one
            return service.createSession({ ...scope, title: `Chat — ${new Date().toLocaleString()}` }).pipe(
              switchMap(session => {
                patchState(store, { session });
                return [[] as ChatMessage[]]; // brand-new session, empty history
              })
            );
          }),
          tapResponse({
            next: messages => patchState(store, { messages }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

    startNewSession: rxMethod<Scope>(
      pipe(
        tap(() => patchState(store, { messages: [], error: null })),
        exhaustMap(scope => service.createSession({ ...scope, title: `Chat — ${new Date().toLocaleString()}` }).pipe(
          tapResponse({
            next: session => patchState(store, { session }),
            error: (err: Error) => patchState(store, { error: err.message }),
          })
        ))
      )
    ),

  })),
);
