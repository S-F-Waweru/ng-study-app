export type ScopeType = 'Workspace' | 'Folder';

export interface Scope {
  scopeId: string;
  scopeType: ScopeType;
}

export function scopeToParams(scope: Scope): Record<string, string> {
  return { scopeId: scope.scopeId, scopeType: scope.scopeType };
}
