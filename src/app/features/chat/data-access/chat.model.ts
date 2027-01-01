import { ChatScopeTarget, ScopeType } from '../../../core/models/scope.model';

/** Alias matching the backend DTO name. */
export type ChatScopeTargetDto = ChatScopeTarget;

export interface ChatSession {
  id: string;
  scopeId: string;
  scopeType: ScopeType;
  title: string;
  createdAt: string;
  /** Null when listed via GET /api/chat/sessions — populated on create. */
  targets: ChatScopeTargetDto[] | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  retrievedChunkIds: string[];
  createdAt: string;
  /** Assistant messages only; persisted server-side, so history includes it. */
  sources: RetrievedSource[] | null;
}

/** One retrieved passage behind an assistant answer (`[S1]`, `[S2]`, …). */
export interface RetrievedSource {
  /** The label the model cites in the answer text, e.g. "S1". */
  label: string;
  chunkId: string;
  /** Document / note / scribble id. */
  sourceId: string;
  sourceType: 'document' | 'note' | 'scribble';
  title: string | null;
  /** Jump target inside the source: "p.42", "slide 3", "sheet:Overview", "frame:Networking". */
  locator: string | null;
  /** Human-readable outline path, e.g. "Kubernetes > Networking > Services". */
  headingPath: string | null;
  /** 0..1, higher is better. */
  score: number;
}

export interface CreateChatSessionRequest {
  title: string;
  /** At least one target is required; replaces the legacy single-scope fields. */
  targets?: ChatScopeTargetDto[];
  /** Legacy single-scope path — still accepted by the API. */
  scopeId?: string | null;
  scopeType?: ScopeType | null;
}

export interface SendMessageRequest {
  content: string;
}

/** `GET /api/chat/sessions/{id}/scope` — what the chat can actually retrieve. */
export interface ChatScopeSummaryDto {
  sessionId: string;
  declaredTargets: number;
  /** 0 means the chat will answer "no context" (and POST messages returns 409). */
  resolvedChunks: number;
  targets: ChatScopeTargetDto[];
}
