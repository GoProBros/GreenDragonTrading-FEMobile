// WorkspaceType: 1 = Web, 2 = Mobile
export type WorkspaceType = 1 | 2;

export interface Workspace {
  id: number;
  workspaceName: string;
  type: WorkspaceType;
  layoutJson: {
    modules?: Array<{
      i?: string;
      type?: string;
      title?: string;
      x?: number;
      y?: number;
      w?: number;
      h?: number;
      activeLayoutId?: number;
    }>;
  };
  isDefault: boolean;
  shareCode?: string;
}

// Backend MyWorkspacesDto shape
export interface MyWorkspacesDto {
  webWorkspaces: Workspace[];
  mobileWorkspaces: Workspace[];
}

export interface CreateWorkspaceRequest {
  workspaceName: string;
  layoutJson: {
    modules: Array<{
      i: string;
      type: string;
      title: string;
      x: number;
      y: number;
      w: number;
      h: number;
    }>;
  };
  type: WorkspaceType;
  isDefault: boolean;
}

export interface UpdateWorkspaceRequest {
  workspaceId: number;
  workspaceName: string;
  layoutJson: {
    modules: Array<{
      i: string;
      type: string;
      title: string;
      x: number;
      y: number;
      w: number;
      h: number;
    }>;
  };
  isDefault: boolean;
}
