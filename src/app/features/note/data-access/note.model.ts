import { Scope, ScopeType } from '../../../core/models/scope.model';

export interface Note {
  id: string;
  scopeId: string;
  scopeType: ScopeType;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string | null;
}

export interface CreateNoteRequest extends Scope {
  title: string;
  content: string;
}

export interface UpdateNoteRequest {
  title: string;
  content: string;
}
