export type ScopeType = 'Workspace' | 'Folder';

/**
 * Chat targets are wider than storage scopes: a chat can additionally be
 * focused on a single document, note or scribble (backend §3.3).
 */
export type ChatScopeType = ScopeType | 'Document' | 'Note' | 'Scribble';

export interface Scope {
  scopeId: string;
  scopeType: ScopeType;
}

/** One entry of a chat session's `targets` list. */
export interface ChatScopeTarget {
  targetType: ChatScopeType;
  targetId: string;
  /** Also pull in notes <-> scribbles linked to the target. */
  includeLinked: boolean;
  /** Also widen to the owning folder / workspace. */
  includeAncestors: boolean;
}

export function scopeToParams(scope: Scope): Record<string, string> {
  return { scopeId: scope.scopeId, scopeType: scope.scopeType };
}

/** Default chat target for the currently selected workspace or folder. */
export function scopeToChatTarget(scope: Scope): ChatScopeTarget {
  return {
    targetType: scope.scopeType,
    targetId: scope.scopeId,
    includeLinked: false,
    includeAncestors: false,
  };
}
