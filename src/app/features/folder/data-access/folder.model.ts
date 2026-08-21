export interface Folder {
  id: string;
  workspaceId: string;
  parentFolderId: string | null;
  name: string;
  createdAt: string;
}

export interface CreateFolderRequest {
  workspaceId: string;
  parentFolderId: string | null;
  name: string;
}

export interface UpdateFolderRequest {
  name: string;
}
