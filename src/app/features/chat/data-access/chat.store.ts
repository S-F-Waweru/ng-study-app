import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { Observable, catchError, exhaustMap, forkJoin, of, pipe, switchMap, tap } from 'rxjs';
import { tapResponse } from '@ngrx/operators';
import { inject } from '@angular/core';
import { ChatService } from './chat.service';
import { ChatMessage, ChatScopeSummaryDto, ChatSession } from './chat.model';
import { Scope, scopeToChatTarget } from '../../../core/models/scope.model';
import { ApiError } from '../../../core/services/api.service';

interface ChatState {
  session: ChatSession | null;
  /** All sessions of the active scope, newest first — lets the user pick one to continue. */
  sessions: ChatSession[];
  messages: ChatMessage[];
  /** What the current session can retrieve (GET …/scope); null until loaded. */
  scopeSummary: ChatScopeSummaryDto | null;
  loadingHistory: boolean;
  sending: boolean;
  error: string | null;
}

const initialState: ChatState = {
  session: null,
  sessions: [],
  messages: [],
  scopeSummary: null,
  loadingHistory: false,
  sending: false,
  error: null,
};

/** A new chat is scoped by `targets`; the active Workspace/Folder becomes one target. */
function newSessionRequest(scope: Scope) {
  return {
    title: `Chat — ${new Date().toLocaleString()}`,
    targets: [scopeToChatTarget(scope)],
  };
}

/** The scope summary is advisory — never let it block the conversation itself. */
function summaryOf(service: ChatService, sessionId: string): Observable<ChatScopeSummaryDto | null> {
  return service.getScopeSummary(sessionId).pipe(catchError(() => of(null)));
}

/** 409 on send means everything the chat could see was deleted or unindexed. */
function describeChatError(error: Error): string {
  if (error instanceof ApiError && error.statusCode === 409) {
    return 'Everything in this chat’s scope was deleted or is no longer indexed. Start a new chat, or add material and try again.';
  }
  return error.message;
}

export const ChatStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(ChatService)) => {
    /** Re-read what the session can retrieve — used after a send or by the warning banner. */
    const refreshScopeSummary = rxMethod<string>(
      pipe(
        switchMap(sessionId =>
          service.getScopeSummary(sessionId).pipe(
            tapResponse({
              next: scopeSummary => patchState(store, { scopeSummary }),
              error: () => {}, // advisory only — the composer keeps working without it
            }),
          ),
        ),
      ),
    );

    return {
      /**
       * Entering a scope: list its sessions and resume the newest one, or create the
       * first session when none exist. Continuing a conversation is simply posting more
       * messages to the same session id — the backend keeps appending there.
       */
      resumeOrStart: rxMethod<Scope>(
        pipe(
          tap(() =>
            // reset fully — a half-switched scope must never post into the previous session
            patchState(store, {
              session: null,
              sessions: [],
              messages: [],
              scopeSummary: null,
              loadingHistory: true,
              error: null,
            }),
          ),
          switchMap(scope =>
            service.getSessions(scope).pipe(
              switchMap(sessions => {
                patchState(store, { sessions });
                if (sessions.length > 0) {
                  // newest first from the API — resume the most recent conversation
                  const latest = [...sessions].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
                  patchState(store, { session: latest });
                  return forkJoin({
                    messages: service.getHistory(latest.id),
                    scopeSummary: summaryOf(service, latest.id),
                  });
                }
                // no existing session — start one scoped to this Workspace/Folder
                return service.createSession(newSessionRequest(scope)).pipe(
                  switchMap(session => {
                    patchState(store, { session, sessions: [session] });
                    return forkJoin({
                      messages: of([] as ChatMessage[]), // brand-new session, empty history
                      scopeSummary: summaryOf(service, session.id),
                    });
                  }),
                );
              }),
              tapResponse({
                next: ({ messages, scopeSummary }) =>
                  patchState(store, { messages, scopeSummary, loadingHistory: false }),
                error: (err: Error) => patchState(store, { error: err.message, loadingHistory: false }),
              }),
            ),
          ),
        ),
      ),

      /** Continue an older conversation chosen from the session list. */
      selectSession: rxMethod<ChatSession>(
        pipe(
          tap(session =>
            patchState(store, { session, messages: [], scopeSummary: null, loadingHistory: true, error: null }),
          ),
          switchMap(session =>
            forkJoin({
              messages: service.getHistory(session.id),
              scopeSummary: summaryOf(service, session.id),
            }).pipe(
              tapResponse({
                next: ({ messages, scopeSummary }) =>
                  patchState(store, { messages, scopeSummary, loadingHistory: false }),
                error: (err: Error) => patchState(store, { error: err.message, loadingHistory: false }),
              }),
            ),
          ),
        ),
      ),

      startNewSession: rxMethod<Scope>(
        pipe(
          exhaustMap(scope =>
            service.createSession(newSessionRequest(scope)).pipe(
              switchMap(session =>
                forkJoin({
                  session: of(session),
                  scopeSummary: summaryOf(service, session.id),
                }),
              ),
              tapResponse({
                next: ({ session, scopeSummary }) =>
                  patchState(store, {
                    session,
                    scopeSummary,
                    messages: [],
                    error: null,
                    sessions: [session, ...store.sessions()],
                  }),
                error: (err: Error) => patchState(store, { error: err.message }),
              }),
            ),
          ),
        ),
      ),

      refreshScopeSummary,

      clearError(): void {
        patchState(store, { error: null });
      },

      sendMessage: rxMethod<string>(
        pipe(
          tap(content => {
            const session = store.session();
            if (!session) return;
            // optimistic append of the user's own message — don't wait for the round trip to show it
            const optimisticUserMessage: ChatMessage = {
              id: crypto.randomUUID(),
              role: 'user',
              content,
              retrievedChunkIds: [],
              createdAt: new Date().toISOString(),
              sources: null,
            };
            patchState(store, {
              messages: [...store.messages(), optimisticUserMessage],
              sending: true,
              error: null,
            });
          }),
          exhaustMap(content => {
            const session = store.session();
            if (!session) return [];
            return service.sendMessage(session.id, { content }).pipe(
              tapResponse({
                next: assistantMessage => {
                  // the endpoint returns only the assistant message — the optimistic
                  // user copy above already stands in for the stored user turn
                  patchState(store, {
                    messages: [...store.messages(), assistantMessage],
                    sending: false,
                  });
                  refreshScopeSummary(session.id);
                },
                error: (err: Error) => patchState(store, { error: describeChatError(err), sending: false }),
              }),
            );
          }),
        ),
      ),
    };
  }),
);
