import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import {
  ChatScopeSummaryDto,
  CreateChatSessionRequest,
  ChatMessage,
  ChatSession,
  SendMessageRequest,
} from './chat.model';
import { Scope, scopeToParams } from '../../../core/models/scope.model';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly api = inject(ApiService);
  private readonly base = '/chat';

  createSession(request: CreateChatSessionRequest) {
    return this.api.post<ChatSession>(`${this.base}/sessions`, request);
  }

  getHistory(sessionId: string) {
    return this.api.get<ChatMessage[]>(`${this.base}/sessions/${sessionId}/messages`);
  }

  sendMessage(sessionId: string, request: SendMessageRequest) {
    return this.api.post<ChatMessage>(`${this.base}/sessions/${sessionId}/messages`, request, {
      // The backend blocks until the LLM replies (5 min server-side timeout) — allow up to that.
      timeoutMs: 300_000,
    });
  }

  getSessions(scope: Scope) {
    return this.api.get<ChatSession[]>(`${this.base}/sessions`, scopeToParams(scope));
  }

  /** What the session can actually retrieve — 0 chunks means the chat has no material. */
  getScopeSummary(sessionId: string) {
    return this.api.get<ChatScopeSummaryDto>(`${this.base}/sessions/${sessionId}/scope`);
  }
}
