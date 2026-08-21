import { Scope, ScopeType } from '../../../core/models/scope.model';

export interface Scribble {
  id: string;
  scopeId: string;
  scopeType: ScopeType;
  title: string;
  canvasData: string; // raw Excalidraw scene JSON, stored as-is — matches backend §5
  extractedText: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface CreateScribbleRequest extends Scope {
  title: string;
  canvasData: string;
}

export interface UpdateScribbleRequest {
  title: string;
  canvasData: string;
}
