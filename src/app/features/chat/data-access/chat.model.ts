import { Scope, ScopeType } from '../../../core/models/scope.model';

export interface ChatSession {
  id: string;
  scopeId: string;
  scopeType: ScopeType;
  title: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  retrievedChunkIds: string[];
  createdAt: string;
}

export interface CreateChatSessionRequest extends Scope {
  title: string;
}

export interface SendMessageRequest {
  content: string;
}
