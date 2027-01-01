export interface Workspace {
  id: string;
  name: string;
  /** Workspace-level AI context — pinned into every chat's system prompt. */
  description: string | null;
  customInstructions: string | null;
  createdAt: string;
}

// On create/update: `description`/`customInstructions` null = keep stored value,
// "" or whitespace = clear, any value = replace (backend §3.7 merge semantics).
export interface CreateWorkspaceRequest {
  name: string;
  description?: string | null;
  customInstructions?: string | null;
}

export interface UpdateWorkspaceRequest {
  name: string;
  description?: string | null;
  customInstructions?: string | null;
}
