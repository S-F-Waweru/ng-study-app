import { ScopeType } from '../../../core/models/scope.model';

export interface Document {
  id: string;
  scopeId: string;
  scopeType: ScopeType;
  filename: string;
  createdAt: string;
}
